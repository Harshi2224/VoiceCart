export default function FloatingShowcase() {
  // Pure visual product objects positioned strictly in right/outer decorative safe zones (NO overlap with left text)
  const collageObjects = [
    { id: 'obj-milk', emoji: '🥛', posClass: 'zone-top-right', animClass: 'collage-float-1', sizeClass: 'size-xl' },
    { id: 'obj-water', emoji: '💧', posClass: 'zone-mid-right', animClass: 'collage-float-2', sizeClass: 'size-lg' },
    { id: 'obj-orange', emoji: '🍊', posClass: 'zone-bottom-right', animClass: 'collage-float-3', sizeClass: 'size-xl' },
    { id: 'obj-choc', emoji: '🍫', posClass: 'zone-bottom-center-right', animClass: 'collage-float-4', sizeClass: 'size-md' },
    { id: 'obj-apple', emoji: '🍎', posClass: 'zone-top-center-right', animClass: 'collage-float-1', sizeClass: 'size-lg' },
  ];

  return (
    <div className="editorial-collage-container" aria-hidden="true">
      <div className="collage-ambient-glow" />
      {collageObjects.map((obj) => (
        <div
          key={obj.id}
          className={`collage-object-node ${obj.posClass} ${obj.animClass} ${obj.sizeClass}`}
        >
          <span className="collage-object-glyph">{obj.emoji}</span>
        </div>
      ))}
    </div>
  );
}
