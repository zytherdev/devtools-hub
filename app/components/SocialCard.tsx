export function SocialCard({ title, description, eyebrow = 'Free online developer tools' }: { title: string; description: string; eyebrow?: string }) {
  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '72px 82px',
      color: '#f4f4fa',
      background: 'linear-gradient(135deg, #101116 0%, #1b1c24 58%, #34346d 100%)',
      fontFamily: 'Arial, sans-serif',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 14, color: '#fff', background: '#595be7' }}>D</div>
        <span>DevTools Hub</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1020 }}>
        <div style={{ color: '#b9bbff', fontSize: 20, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{eyebrow}</div>
        <div style={{ fontSize: title.length > 36 ? 54 : 68, fontWeight: 750, lineHeight: 1.05, letterSpacing: '-0.045em' }}>{title}</div>
        <div style={{ color: '#c1c3ce', fontSize: 26, lineHeight: 1.35 }}>{description}</div>
      </div>
      <div style={{ color: '#a5a7b3', fontSize: 20 }}>devtools.zyther.dev</div>
    </div>
  )
}
