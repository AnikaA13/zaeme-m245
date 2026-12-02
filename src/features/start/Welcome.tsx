import { Link } from 'react-router';
import { intent } from '../auth/intent';
export function Choices() {
  return (
    <div className="choices">
      <Link
        className="primary"
        to="/household/create"
        onClick={() => intent.set('create')}
      >
        Haushalt erstellen
      </Link>
      <Link className="secondary" to="/join" onClick={() => intent.set('join')}>
        Haushalt beitreten
      </Link>
    </div>
  );
}
export function Welcome() {
  return (
    <>
      <h1>Gemeinsam alles im Blick.</h1>
      <p>
        Wisst, was ihr zu Hause habt, was bald abläuft und was ihr noch
        einkaufen müsst.
      </p>
      <div className="choices">
        <Link className="primary" to="/auth/login">
          Anmelden
        </Link>
        <Link className="secondary" to="/auth/register">
          Registrieren
        </Link>
      </div>
    </>
  );
}
