import { productSymbols } from './domain';
import { Glyph } from '../../components/ui/Glyph';
// Nur eindeutig bezeichnete Produkte erhalten eine produktspezifische Illustration.
export function ProductIcon({
  name,
  symbol,
}: {
  name: string;
  symbol?: string | null;
}) {
  if (symbol && Object.hasOwn(productSymbols, symbol))
    return (
      <span className="product-icon chosen-symbol" aria-hidden="true">
        {symbol}
      </span>
    );
  const label = name.trim().toLocaleLowerCase('de-CH');
  let art;
  let tint = 'neutral';
  if (/^(naturjoghurt|joghurt)( nature)?$/.test(label)) {
    tint = 'berry';
    art = (
      <>
        <path fill="#f9efe2" d="m8 12 3 18h13l3-18z" />
        <path fill="#aaa1d7" d="m10 19 1 7h14l1-7z" />
        <path fill="#c8bfe9" d="m7 9 20-2 2 5-22 2z" />
      </>
    );
  } else if (/^(cherrytomaten|tomaten|tomate)$/.test(label)) {
    tint = 'tomato';
    art = (
      <>
        <path fill="#ef8d79" d="M24 18c5-4 10 0 9 5-1 6-7 8-11 4" />
        <path
          fill="#ed7c71"
          d="M16 12c-7-3-13 3-11 10 2 8 12 11 18 5 6-7 1-15-7-15z"
        />
        <path fill="#689775" d="m11 9 5 3 3-6 1 6 5 1-7 3-6-1 3-2z" />
      </>
    );
  } else if (/^(vollmilch|milch|haferdrink)$/.test(label)) {
    tint = 'milk';
    art = (
      <>
        <path fill="#f6f5ec" d="m10 12 4-6h10l4 7v17H10z" />
        <path fill="#b2d4c5" d="M10 17h18v9H10z" />
        <path fill="#85afa2" d="m22 13 6-1v18h-6z" />
        <path d="M14 6h10V3H14zm0 0 8 7H10" fill="#b7d8ca" />
      </>
    );
  } else if (/^(sauerteigbrot|brot|ruchbrot)$/.test(label)) {
    tint = 'bread';
    art = (
      <>
        <path
          fill="#dcac6d"
          d="M4 23c0-8 10-17 20-15 9 2 10 8 6 14-5 8-23 12-26 1z"
        />
        <path d="m12 15 3 5m4-9 4 6" fill="none" />
      </>
    );
  } else if (label === 'haferflocken') {
    tint = 'bread';
    art = (
      <>
        <path fill="#e9cd91" d="m9 5 17 1-1 6 3 17-20 1 2-19z" />
        <path fill="#fff4dc" d="M11 15h13v10H11z" />
        <path d="m15 22 5-5m-3 3-2-1m4 0 2 1" fill="none" />
      </>
    );
  }
  return (
    <span className={'product-icon ' + tint}>
      {art ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 36 36"
          width="36"
          height="36"
          stroke="#48415b"
          strokeWidth="1.35"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {art}
        </svg>
      ) : (
        <Glyph name="box" size={24} />
      )}
    </span>
  );
}
