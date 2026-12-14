import { Link } from 'react-router';
import { Glyph } from '../../components/ui/Glyph';
import { activeScope } from '../auth/session';
import { expiry, quantity, showDate } from './domain';
import { recent, type Item, type Owner } from './read';
import { ProductIcon } from './ProductIcon';

export function Reservation({
  item,
  owners,
}: {
  item: Item;
  owners?: Owner[];
}) {
  if (!item.reserved_quantity) return null;
  const full = !item.free_quantity;
  const who =
    owners?.length === 1
      ? owners[0].user === activeScope().user
        ? 'dich'
        : owners[0].name
      : null;
  const amount = quantity(item.reserved_quantity, item.unit);
  const text = who
    ? full
      ? 'Für ' + who + ' reserviert'
      : amount + ' für ' + who + ' reserviert'
    : owners?.length
      ? amount + ' für ' + owners.length + ' Personen reserviert'
      : amount + ' reserviert';
  return (
    <span className="reservation-line">
      <span className="reservation">
        <Glyph name="bookmark" size={13} />
        {text}
      </span>
      {!full && (
        <small>{quantity(item.free_quantity, item.unit)} frei verfügbar</small>
      )}
    </span>
  );
}
export function Fresh({ kind }: { kind: string }) {
  return (
    <span className={'fresh' + (kind === 'Neu' ? ' new' : '')}>{kind}</span>
  );
}
export function StockRow({
  showLocation = true,
  exactDate = false,
  item,
  owners,
  day,
  days,
  now,
}: {
  item: Item;
  owners?: Owner[];
  day: string;
  days: number;
  now?: number;
  showLocation?: boolean;
  exactDate?: boolean;
}) {
  const status = expiry(item.expiry_date, days, day);
  const change = now === undefined ? '' : recent(item, now);
  return (
    <Link
      className={
        'product-row' +
        (item.reserved_quantity && !item.free_quantity ? ' fully-reserved' : '')
      }
      to={'/inventory/' + item.id}
    >
      <ProductIcon name={item.name} symbol={item.symbol} />
      <span className="product-body">
        <span className="product-head">
          <strong>
            {item.name}
            {change && <Fresh kind={change} />}
          </strong>
          <span
            className={'due ' + status.kind}
            title={item.expiry_date ? showDate(item.expiry_date) : undefined}
          >
            <Glyph name="clock" size={12} />
            {status.text}
            {exactDate && item.expiry_date && (
              <time dateTime={item.expiry_date}>
                {' '}
                · {showDate(item.expiry_date)}
              </time>
            )}
          </span>
        </span>
        <span className="stock-meta">
          {quantity(item.quantity, item.unit)}
          {showLocation && item.location && <> · {item.location}</>}
        </span>
        <Reservation item={item} owners={owners} />
      </span>
      <Glyph name="next" size={16} />
    </Link>
  );
}
