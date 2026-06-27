const colors = [
  'from-orange-500 to-rose-500',
  'from-violet-500 to-indigo-500',
  'from-teal-500 to-emerald-500',
  'from-sky-500 to-blue-500',
  'from-pink-500 to-fuchsia-500',
];

function colorFor(str = '') {
  let hash = 0;
  for (let c of str) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export default function Avatar({ name = '', size = 'md', online = false, className = '' }) {
  const sizes = {
    xs:  'w-6 h-6 text-2xs',
    sm:  'w-8 h-8 text-xs',
    md:  'w-10 h-10 text-sm',
    lg:  'w-12 h-12 text-base',
    xl:  'w-16 h-16 text-xl',
  };
  const dotSizes = {
    xs: 'w-1.5 h-1.5', sm: 'w-2 h-2', md: 'w-2.5 h-2.5', lg: 'w-3 h-3', xl: 'w-3.5 h-3.5',
  };

  return (
    <div className={`relative flex-shrink-0 ${className}`}>
      <div className={`${sizes[size]} rounded-full bg-gradient-to-br ${colorFor(name)} flex items-center justify-center font-display font-semibold text-white`}>
        {name.charAt(0).toUpperCase()}
      </div>
      {online && (
        <span className={`absolute bottom-0 right-0 ${dotSizes[size]} bg-success-500 border-2 border-[var(--bg)] rounded-full`} />
      )}
    </div>
  );
}
