import MorphSymbol from './MorphSymbol';

const WatchedCheckMorph = ({ checked = false, sizeClass = 'h-4 w-4' }) => (
  <MorphSymbol active={checked} variant="check" sizeClass={sizeClass} />
);

export default WatchedCheckMorph;
