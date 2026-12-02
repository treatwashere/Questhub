import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/ui/States';
import { useDocumentTitle } from '../hooks/useTools';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <EmptyState
      className="mt-10"
      icon={<Compass size={24} />}
      title="This page drifted out of bounds"
      description="The page you’re looking for doesn’t exist. It may have moved, or the link might be wrong."
      action={
        <Link to="/" className="inline-flex h-10 items-center rounded-xl bg-gradient-accent px-4 text-sm font-medium text-accent-fg">
          Back to overview
        </Link>
      }
    />
  );
}
