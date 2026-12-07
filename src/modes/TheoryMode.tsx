import { useCallback, useMemo, useState } from 'react';
import { BoxHistogram, Flashcard } from '../components/Flashcard';
import { RichText } from '../components/RichText';
import { BLOCK_LABELS, THEORY, type TheoryCard, type TheoryKind } from '../data/theory';
import { boxHistogram, boxOf, countLearned, pickNext, review } from '../lib/leitner';
import { useAppState } from '../state/AppStateContext';

type BlockSel = TheoryCard['block'] | 'all';
type KindSel = TheoryKind | 'all';

const KIND_LABELS: Record<TheoryKind, string> = { know: 'знать наизусть', derive: 'уметь выводить' };

export function TheoryMode() {
  const { state, update } = useAppState();
  const [block, setBlock] = useState<BlockSel>('all');
  const [kind, setKind] = useState<KindSel>('all');
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const filter = useCallback((b: BlockSel, k: KindSel) => THEORY.filter((c) => (b === 'all' || c.block === b) && (k === 'all' || c.kind === k)).map((c) => c.id), []);
  const ids = useMemo(() => filter(block, kind), [filter, block, kind]);
  const [currentId, setCurrentId] = useState<string | undefined>(() => pickNext(ids, state.theoryDeck, Math.random));
  const [flipped, setFlipped] = useState(false);

  const changeFilter = (b: BlockSel, k: KindSel) => {
    setBlock(b);
    setKind(k);
    setCurrentId(pickNext(filter(b, k), state.theoryDeck, Math.random));
    setFlipped(false);
  };

  const answer = useCallback((knew: boolean) => {
    if (!currentId) return;
    const deck = review(state.theoryDeck, currentId, knew);
    update((s) => ({ ...s, theoryDeck: review(s.theoryDeck, currentId, knew) }));
    setCurrentId(pickNext(ids, deck, Math.random, currentId));
    setFlipped(false);
  }, [currentId, ids, state.theoryDeck, update]);

  const card = THEORY.find((c) => c.id === currentId);

  return (
    <section className="narrow">
      <header className="mode-head">
        <h2>Теория</h2>
        <p className="muted">Определения, теоремы и таблицы. Проговорите ответ вслух или на листе, затем переверните карточку и честно оцените себя: незнакомые карточки выпадают чаще. Выучено {countLearned(ids, state.theoryDeck)} из {ids.length}.</p>
      </header>
      <div className="filters">
        <div className="seg">
          {(['all', ...Object.keys(BLOCK_LABELS)] as BlockSel[]).map((b) => (
            <button key={b} type="button" className={`seg-btn ${block === b ? 'active' : ''}`} onClick={() => changeFilter(b, kind)}>{b === 'all' ? 'Все темы' : BLOCK_LABELS[b]}</button>
          ))}
        </div>
        <div className="seg">
          {(['all', 'know', 'derive'] as KindSel[]).map((k) => (
            <button key={k} type="button" className={`seg-btn ${kind === k ? 'active' : ''}`} onClick={() => changeFilter(block, k)}>{k === 'all' ? 'всё' : KIND_LABELS[k]}</button>
          ))}
        </div>
        <div className="seg">
          <button type="button" className={`seg-btn ${view === 'cards' ? 'active' : ''}`} onClick={() => setView('cards')}>Карточки</button>
          <button type="button" className={`seg-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>Списком</button>
        </div>
      </div>
      {view === 'list' ? (
        <div className="theory-list">
          {THEORY.filter((c) => ids.includes(c.id)).map((c) => (
            <details key={c.id} className="card theory-item">
              <summary><RichText text={c.question} /> <span className="badge">{KIND_LABELS[c.kind]}</span></summary>
              <RichText text={c.answer} block />
            </details>
          ))}
        </div>
      ) : card ? (
        <Flashcard
          key={card.id}
          box={boxOf(state.theoryDeck, card.id)}
          flipped={flipped}
          onFlip={() => setFlipped(true)}
          onAnswer={answer}
          revealLabel="Показать ответ"
          knowLabels={['Не знаю', 'Знаю']}
          front={<>
            <div className="card-topic">{BLOCK_LABELS[card.block]} · {KIND_LABELS[card.kind]}{card.exam ? ` · экзамен: ${card.exam}` : ''}</div>
            <div className="card-title"><RichText text={card.question} /></div>
          </>}
          back={<RichText text={card.answer} block />}
        />
      ) : <p className="muted">Нет карточек с такими фильтрами.</p>}
      <BoxHistogram hist={boxHistogram(ids, state.theoryDeck)} />
    </section>
  );
}
