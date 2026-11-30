export default function BiText({
  hi,
  hiDeva,
  en,
  language = 'hinglish',
  hiClassName = 'text-text font-medium',
  enClassName = 'text-xs text-muted leading-tight',
  className = '',
}) {
  const primary = language === 'deva' && hiDeva ? hiDeva : hi;

  return (
    <span className={`flex flex-col ${className}`}>
      <span className={hiClassName}>{primary}</span>
      {en ? <span className={enClassName}>{en}</span> : null}
    </span>
  );
}
