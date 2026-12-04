export default function Loading() {
  return (
    <div className="container page" aria-busy="true">
      <div className="pdp">
        <div className="skel" style={{ aspectRatio: 1, borderRadius: 20 }} />
        <div className="stack"><div className="skel" style={{ height: 34, width: '70%' }} /><div className="skel" style={{ height: 28, width: 120 }} /><div className="skel" style={{ height: 52 }} /><div className="skel" style={{ height: 72 }} /></div>
      </div>
    </div>
  );
}
