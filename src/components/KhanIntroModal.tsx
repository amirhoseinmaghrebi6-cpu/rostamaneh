import { KhanStory } from '../game/stories';

interface KhanIntroModalProps {
  story: KhanStory;
  onStart: () => void;
}

export function KhanIntroModal({ story, onStart }: KhanIntroModalProps) {
  return (
    <div className="modal-backdrop">
      <div
        className="modal-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          borderColor: 'rgba(251, 191, 36, 0.55)',
          textAlign: 'center',
        }}
      >
        <div style={{ position: 'relative', height: 155, overflow: 'hidden' }}>
          <img
            src={`./assets/khan${story.id}-bg.jpg`}
            alt={story.title}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              display: 'block',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(12,7,4,0.2) 0%, rgba(16,9,5,0.88) 78%, #160c07 100%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              padding: '12px 16px',
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fde047' }}>
              📜 حکایت شاهنامه
            </div>
            <h2
              style={{
                margin: '4px 0 0',
                fontSize: 20,
                fontWeight: 900,
                color: '#fef3c7',
              }}
            >
              {story.title}
            </h2>
          </div>
        </div>

        <div style={{ padding: '14px 18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 800,
              color: '#fbbf24',
              fontStyle: 'italic',
              lineHeight: 1.7,
            }}
          >
            {story.motto}
          </div>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              lineHeight: 1.85,
              color: '#e7d8c5',
            }}
          >
            {story.narrative}
          </p>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: '#fda4af',
              background: 'rgba(185, 28, 28, 0.16)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              borderRadius: 10,
              padding: '7px 10px',
            }}
          >
            👑 {story.bossTeaser}
          </div>
          <button className="btn-primary" onClick={onStart}>
            <span>⚔️</span>
            <span>به پیش پهلوان!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
