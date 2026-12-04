export default function Loading() {
  return (
    <div className="container page" aria-busy="true">
      <div className="skel" style={{ height: 36, width: 220, marginTop: 16 }} />
      <div className="skel" style={{ height: 50, margin: '18px 0' }} />
      <div className="products v-medium">{Array.from({ length: 8 }, (_, i) => <div key={i} className="product-card"><div className="media skel" style={{ aspectRatio: 1 }} /><div className="info"><div className="skel" style={{ height: 14, width: '80%' }} /><div className="skel" style={{ height: 14, width: '40%' }} /></div></div>)}</div>
    </div>
  );
}
