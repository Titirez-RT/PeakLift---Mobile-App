// profile picture in a circle, or the first letter of the name when there is none
export default function Avatar({ me, className = "size-12 text-lg" }) {
  const shape = `shrink-0 rounded-full ${className}`;
  if (me.image) return <img src={me.image} alt="" className={`${shape} object-cover`} />;
  return (
    <span aria-hidden="true" className={`${shape} flex items-center justify-center bg-accent/15 font-semibold text-accent`}>
      {[...me.username][0]?.toUpperCase()}
    </span>
  );
}
