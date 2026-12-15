import { lazy, Suspense, useSyncExternalStore } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { AuthForm } from '../features/auth/AuthPages';
import { intent } from '../features/auth/intent';
import {
  announce,
  dismissCallback,
  logout,
  refresh,
  snapshot,
  subscribe,
} from '../features/auth/session';
import { Welcome, Choices } from '../features/start/Welcome';
import {
  ProfileForm,
  CreatePage,
  JoinPage,
} from '../features/household/Onboarding';
import { HouseholdPage } from '../features/household/HouseholdPage';
import { Navigation } from '../components/navigation/Navigation';
import { InventoryList } from '../features/inventory/List';
import { Detail } from '../features/inventory/Detail';
import { ProductForm } from '../features/capture/ProductForm';
import { ShoppingPage } from '../features/shopping/ShoppingPage';
import { ShoppingForm } from '../features/shopping/ShoppingForm';
import { HouseholdSync } from '../features/household/HouseholdSync';
import { PendingWrites } from '../features/inventory/writes';
import { UndoConsume } from '../features/inventory/undo';
import {
  CaptureSelection,
  ScannerLoading,
} from '../features/capture/CaptureActions';

const ScanPage = lazy(() =>
  import('../features/capture/ScanPage').catch(() => ({
    default: () => <ScannerLoading failed />,
  })),
);

function subscribeConnection(fn: () => void) {
  window.addEventListener('online', fn);
  window.addEventListener('offline', fn);
  return () => {
    window.removeEventListener('online', fn);
    window.removeEventListener('offline', fn);
  };
}
export function Application() {
  const navigate = useNavigate();
  const online = useSyncExternalStore(
    subscribeConnection,
    () => navigator.onLine,
  );
  const state = useSyncExternalStore(subscribe, snapshot);
  const { pathname: path, key } = useLocation();
  const { phase, account, user } = state;
  const target = (to: string) => <Navigate replace to={to} />;
  function page() {
    if (
      !online &&
      (!account?.home || path === '/household' || path === '/join')
    )
      return (
        <>
          <h1>Keine Netzwerkverbindung</h1>
          <p role="status">
            Sobald du wieder online bist, prüfen wir deinen Zugang erneut.
          </p>
        </>
      );
    if (phase === 'config')
      return (
        <>
          <h1>Konfiguration fehlt</h1>
          <p role="alert">
            zäme kann die Verbindung zum Testdienst nicht herstellen. Bitte
            melde dies der Projektgruppe.
          </p>
        </>
      );
    if (phase === 'initial' || phase === 'loading')
      return (
        <p role="status">
          {phase === 'initial'
            ? 'Sitzung wird geprüft …'
            : 'Profil und Haushalt werden geladen …'}
        </p>
      );
    if (state.callbackError)
      return (
        <>
          <h1>Link nicht mehr gültig</h1>
          <p>
            Melde dich mit deinem Benutzernamen an. Falls du dein Passwort
            vergessen hast, verwende deinen gespeicherten Rettungscode.
          </p>
          <Link onClick={dismissCallback} to="/auth/login">
            Zur Anmeldung
          </Link>
          <Link onClick={dismissCallback} to="/auth/forgot-password">
            Passwort wiederherstellen
          </Link>
        </>
      );
    if (!user) {
      switch (path) {
        case '/welcome':
          return <Welcome />;
        case '/join':
          return target('/auth/login');
        case '/auth/login':
          return <AuthForm key="login" mode="login" />;
        case '/auth/register':
          return <AuthForm key="register" mode="register" />;
        case '/auth/confirm':
          return target('/auth/login');
        case '/auth/forgot-password':
          return <AuthForm key="forgot" mode="forgot" />;
        case '/household/create':
          return <CreateAuthRedirect />;
        case '/household':
        case '/profile/setup':
          return target('/auth/login');
        default:
          return target('/welcome');
      }
    }
    if (phase === 'error' || !account)
      return (
        <>
          <h1>Laden fehlgeschlagen</h1>
          <p role="alert">
            Prüfe deine Verbindung, um dein Profil und deinen Haushalt zu laden.
          </p>
          <button onClick={() => void refresh()}>Erneut laden</button>
        </>
      );
    if (!account.profile)
      return path === '/profile/setup' ? (
        <>
          <h1>Wie heisst du?</h1>
          <p>Dein Haushalt sieht diesen Namen.</p>
          <ProfileForm account={account} />
        </>
      ) : (
        target('/profile/setup')
      );
    if (!account.home) {
      if (path === '/join') return <JoinPage key={state.inviteRevision} />;
      if (path === '/household/create') return <CreatePage />;
      const choice = intent.get();
      if (choice)
        return target(
          choice.purpose === 'join' ? '/join' : '/household/create',
        );
      if (path !== '/') return target('/');
      return (
        <>
          <h1>Dein Haushalt</h1>
          <p>
            Erstelle einen Haushalt oder tritt mit einer Einladung bei. Falls du
            das Gerät gewechselt hast, öffne den ursprünglichen Einladungslink
            erneut.
          </p>
          <Choices />
          <details>
            <summary>Anzeigenamen bearbeiten</summary>
            <ProfileForm key={account.profile.version} account={account} />
          </details>
        </>
      );
    }
    if (path === '/household')
      return <HouseholdPage user={user} account={account} />;
    if (path === '/join')
      return (
        <>
          <h1>Du gehörst bereits zu einem Haushalt.</h1>
          <Link to="/household" onClick={() => intent.clear()}>
            Zum Haushalt
          </Link>
        </>
      );
    if (path === '/inventory' || path === '/')
      return (
        <InventoryList
          key={path}
          overview={path === '/'}
          days={account.home.warning_days}
        />
      );
    if (path === '/capture') return <CaptureSelection />;
    if (path === '/capture/manual') return <ProductForm key={key} />;
    if (path === '/capture/scan')
      return (
        <Suspense fallback={<ScannerLoading />}>
          <ScanPage key={key} />
        </Suspense>
      );
    if (path === '/shopping/add') return <ShoppingForm />;
    if (path === '/shopping' || path.startsWith('/shopping/edit/'))
      return <ShoppingPage editId={path.split('/')[3]} />;
    const [, section, id, action = ''] = path.split('/');
    if (section === 'inventory' && id)
      return (
        <Detail
          key={path}
          id={id}
          action={action}
          days={account.home.warning_days}
        />
      );
    return target('/');
  }
  return (
    <div key={state.epoch + '-' + (account?.home?.g ?? '')} className="content">
      {user && account?.home && <HouseholdSync />}
      {user && <PendingWrites />}
      {!online && account?.home && (
        <p role="alert">
          Offline · Angezeigte Daten können veraltet sein. Änderungen benötigen
          eine Verbindung.
        </p>
      )}
      {state.notice ? (
        <div className="snackbar">
          <span role="status">{state.notice}</span>
          <button
            className="icon-action"
            onClick={() => announce('')}
            aria-label="Meldung schliessen"
          >
            ×
          </button>
        </div>
      ) : (
        user && account?.home && <UndoConsume />
      )}
      {page()}
      {user && account?.home && <Navigation />}
      {user && (!account?.home || path === '/household') && (
        <button
          className="text-button"
          onClick={async () => {
            await logout();
            if (!snapshot().user) void navigate('/welcome', { replace: true });
          }}
        >
          Abmelden
        </button>
      )}
    </div>
  );
}
function CreateAuthRedirect() {
  intent.set('create');
  return <Navigate replace to="/auth/register" />;
}
