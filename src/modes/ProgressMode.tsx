import { useState } from 'react';
import { BoxHistogram } from '../components/Flashcard';
import { RichText } from '../components/RichText';
import { CHAPTERS } from '../learn/chapters';
import { MISTAKE_NAMES } from '../data/mistakes';
import { THEORY } from '../data/theory';
import { TASK_TYPES, WORK_LABELS, typesOfWork } from '../data/taskTypes';
import { boxHistogram, countLearned } from '../lib/leitner';
import { navigate } from '../lib/router';
import { weaknessWeight } from '../lib/select';
import type { WorkId } from '../lib/types';
import { useAppState } from '../state/AppStateContext';

const WORK_IDS: WorkId[] = [1, 2, 3, 4, 5, 'exam'];

export function ProgressMode() {
  const { state, update, reset, saveFailed } = useAppState();
  const [confirmReset, setConfirmReset] = useState(false);
  const weak = Object.values(TASK_TYPES)
    .filter((t) => (state.stats[t.id]?.attempts ?? 0) > 0)
    .sort((a, b) => weaknessWeight(state.stats[b.id]) - weaknessWeight(state.stats[a.id]))
    .slice(0, 5)
    .filter((t) => weaknessWeight(state.stats[t.id]) > 1.5);
  const mistakeTitles = new Map<string, number>(Object.entries(state.mistakes));
  const theoryIds = THEORY.map((c) => c.id);

  return (
    <section className="narrow">
      <header className="mode-head">
        <h2>Прогресс</h2>
        <p className="muted">Статистика хранится только в этом браузере.{saveFailed && <strong className="bad-text"> Сохранить не удалось (приватный режим?)</strong>}</p>
      </header>

      {weak.length > 0 && (
        <div className="card">
          <div className="panel-title">Слабые места — в практике «вперемешку» они выпадают чаще</div>
          <div className="type-list">
            {weak.map((t) => (
              <button key={t.id} type="button" className="type-chip" onClick={() => navigate('practice', t.id)}>
                <RichText text={t.title} /> <span className="type-stat bad-text">{state.stats[t.id].correct}/{state.stats[t.id].attempts}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {WORK_IDS.map((w) => {
        const types = typesOfWork(w);
        if (types.length === 0) return null;
        return (
          <div className="card" key={String(w)}>
            <div className="panel-title">{WORK_LABELS[String(w)]}</div>
            <table className="stats-table">
              <thead><tr><th>Тип задачи</th><th>Попыток</th><th>Верно</th><th /></tr></thead>
              <tbody>
                {types.map((t) => {
                  const s = state.stats[t.id];
                  const rate = s && s.attempts ? s.correct / s.attempts : null;
                  return (
                    <tr key={t.id}>
                      <td><RichText text={t.title} />{t.variation && <span className="badge">вариация</span>}</td>
                      <td>{s?.attempts ?? 0}</td>
                      <td className={rate === null ? 'muted' : rate >= 0.7 ? 'ok-text' : 'bad-text'}>{rate === null ? '—' : `${Math.round(rate * 100)}%`}</td>
                      <td><button type="button" className="btn small-btn" onClick={() => navigate('practice', t.id)}>Решать</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}

      {mistakeTitles.size > 0 && (
        <div className="card">
          <div className="panel-title">Типичные ошибки, которые вы допускали</div>
          <ul className="history">
            {[...mistakeTitles].sort((a, b) => b[1] - a[1]).map(([id, n]) => <li key={id}><span>{MISTAKE_NAMES[id] ?? id}</span><span>{n}×</span></li>)}
          </ul>
        </div>
      )}

      <div className="card">
        <div className="panel-title">Теория: выучено {countLearned(theoryIds, state.theoryDeck)} из {theoryIds.length}</div>
        <BoxHistogram hist={boxHistogram(theoryIds, state.theoryDeck)} />
      </div>

      <div className="card">
        <div className="panel-title">Учебник: разобрано глав {state.learnDone.filter((id) => CHAPTERS.some((c) => c.id === id)).length} из {CHAPTERS.length}</div>
      </div>

      <div className="card">
        <div className="panel-title">Настройки</div>
        <label className="switch">
          <input type="checkbox" checked={state.settings.variationsInMock}
            onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, variationsInMock: e.target.checked } }))} />
          Включать вариации в пробную КР
        </label>
        <div className="row actions">
          {confirmReset ? (
            <>
              <span>Стереть всю статистику, карточки и отметки глав?</span>
              <button type="button" className="btn bad" onClick={() => { reset(); setConfirmReset(false); }}>Да, стереть</button>
              <button type="button" className="btn" onClick={() => setConfirmReset(false)}>Отмена</button>
            </>
          ) : (
            <button type="button" className="btn" onClick={() => setConfirmReset(true)}>Сбросить прогресс</button>
          )}
        </div>
      </div>
    </section>
  );
}
