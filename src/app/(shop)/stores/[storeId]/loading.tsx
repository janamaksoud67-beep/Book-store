export default function Loading() {
  return (
    <div className="container page" aria-busy="true">
      <div className="skel" style={{ aspectRatio: '21/9', maxHeight: 280, borderRadius: 28, marginTop: 12 }} />
      <div className="skel" style={{ height: 30, width: 220, margin: '16px 0' }} />
      <div className="products">{Array.from({ length: 8 }, (_, i) => <div key={i} className="product-card"><div className="media skel" /><div className="info"><div className="skel" style={{ height: 14, width: '80%' }} /><div className="skel" style={{ height: 14, width: '40%' }} /></div></div>)}</div>
    </div>
  );
}
