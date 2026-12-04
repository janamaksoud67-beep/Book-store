export default function Loading() {
  return (
    <div className="container page" aria-busy="true">
      <div className="skel" style={{ height: 200, borderRadius: 28, marginTop: 16 }} />
      <div className="skel" style={{ height: 26, width: 160, margin: '28px 0 16px' }} />
      <div className="stores-grid">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="store-card"><div className="store-cover skel" style={{ borderRadius: 0 }} /><div className="store-card-body"><div className="skel" style={{ height: 20, width: '60%' }} /><div className="skel" style={{ height: 14, width: '40%' }} /></div></div>
        ))}
      </div>
    </div>
  );
}
