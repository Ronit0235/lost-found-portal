// Reusable skeleton shapes
const Rect = ({ className = '' }) => (
  <div className={`skeleton ${className}`} />
);

// Item card skeleton
export function CardSkeleton() {
  return (
    <div className="card flex flex-col overflow-hidden">
      <Rect className="h-44 w-full rounded-none" />
      <div className="p-4 flex flex-col gap-3">
        <div className="flex gap-2">
          <Rect className="h-4 w-14 rounded-full" />
          <Rect className="h-4 w-14 rounded-full" />
        </div>
        <Rect className="h-5 w-4/5" />
        <Rect className="h-3.5 w-full" />
        <Rect className="h-3.5 w-3/5" />
        <div className="pt-2 flex justify-between">
          <Rect className="h-3 w-24" />
          <Rect className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}

// Grid of card skeletons
export function CardGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

// Table row skeleton
export function RowSkeleton({ cols = 5 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-3 px-4">
          <Rect className={`h-4 ${i === 0 ? 'w-32' : i === cols - 1 ? 'w-20' : 'w-24'}`} />
        </td>
      ))}
    </tr>
  );
}

// Stat card skeleton
export function StatSkeleton() {
  return (
    <div className="stat-card">
      <Rect className="h-3 w-20" />
      <Rect className="h-7 w-12 mt-1" />
    </div>
  );
}

// Detail page skeleton
export function DetailSkeleton() {
  return (
    <div className="page">
      <div className="max-w-5xl mx-auto">
        <Rect className="h-4 w-20 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <Rect className="h-72 w-full rounded-2xl" />
            <Rect className="h-56 w-full rounded-2xl" />
          </div>
          <div className="space-y-4">
            <div className="flex gap-2"><Rect className="h-5 w-16 rounded-full" /><Rect className="h-5 w-16 rounded-full" /></div>
            <Rect className="h-8 w-3/4" />
            <Rect className="h-4 w-full" />
            <Rect className="h-4 w-4/5" />
            <Rect className="h-4 w-2/3" />
            <div className="grid grid-cols-2 gap-3 mt-4">
              {[0,1,2,3].map(i => <Rect key={i} className="h-16 rounded-xl" />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Chat conversation skeleton
export function ConvSkeleton() {
  return (
    <div className="flex items-center gap-3 p-4">
      <Rect className="w-10 h-10 rounded-full flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <Rect className="h-3.5 w-28" />
        <Rect className="h-3 w-40" />
      </div>
    </div>
  );
}

export default Rect;
