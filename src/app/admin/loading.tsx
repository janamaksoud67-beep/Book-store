export default function Loading() {
  return (
    <>
      <div className="admin-top"><div className="bar"><div className="skel" style={{ height: 24, width: 180 }} /></div></div>
      <div className="admin-content" aria-busy="true" aria-label="جارٍ التحميل">
        <div className="kpis">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skel" style={{ height: 104, borderRadius: 18 }} />)}</div>
        <div className="orders-grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skel" style={{ height: 220, borderRadius: 18 }} />)}</div>
      </div>
    </>
  );
}
