import { useEffect, useState } from 'react';
import { Code2, Search } from 'lucide-react';
import { challengesApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ProblemPanel from '../components/ProblemPanel';

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState(null);
  const [difficulty, setDifficulty] = useState('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await challengesApi.list({ difficulty, category, search });
        if (!active) return;
        setChallenges(data.challenges || []);
        setCategories(data.categories || []);
        if (data.challenges?.length && (!selected || !data.challenges.some((c) => c.id === selected.id))) {
          setSelected(data.challenges[0]);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [difficulty, category, search]);

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.55rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Code2 size={22} color="#245B85" /> Algorithm Challenge Bank
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Explore available problem categories. Hidden test cases remain protected on the server.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div
        className="card"
        style={{
          marginBottom: 18,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 12,
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder="Search challenges..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="select"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="all">All difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>

        <select
          className="select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading algorithm challenges..." />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {challenges.length === 0 ? (
              <div className="card">No challenges match your filter.</div>
            ) : (
              challenges.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelected(ch)}
                  className="card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    padding: 14,
                    borderColor:
                      selected?.id === ch.id ? 'var(--border-accent)' : 'var(--border-subtle)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>
                    {ch.title}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge badge-${ch.difficulty}`}>{ch.difficulty}</span>
                    <span className="badge badge-neutral">{ch.category}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="card">
            <ProblemPanel challenge={selected} />
          </div>
        </div>
      )}
    </div>
  );
}
