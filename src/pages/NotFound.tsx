import { Link } from 'react-router';
import { Empty } from '../components/ui';

export default function NotFound() {
  return (
    <div className="wrap page">
      <h1 className="sr-only">Page not found</h1>
      <Empty icon="search" title="We could not find that page" text="The link may be old, or the page has moved.">
        <Link to="/" className="btn btn-primary">Go to the start</Link>
      </Empty>
    </div>
  );
}
