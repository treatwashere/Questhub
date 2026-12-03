import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/Toast';
import Overview from './pages/Overview';

const AllTools = lazy(() => import('./pages/AllTools'));
const HeadsetPage = lazy(() => import('./pages/Headset'));
const Optimizer = lazy(() => import('./pages/Optimizer'));
const Storage = lazy(() => import('./pages/Storage'));
const Battery = lazy(() => import('./pages/Battery'));
const Mirror = lazy(() => import('./pages/Mirror'));
const Guardian = lazy(() => import('./pages/Guardian'));
const Screenshots = lazy(() => import('./pages/Screenshots'));
const Wifi = lazy(() => import('./pages/Wifi'));
const Updates = lazy(() => import('./pages/Updates'));
const Library = lazy(() => import('./pages/Library'));
const Sideloader = lazy(() => import('./pages/Sideloader'));
const Guides = lazy(() => import('./pages/Guides'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <Overview /> },
      { path: '/tools', element: <AllTools /> },
      { path: '/headset', element: <HeadsetPage /> },
      { path: '/optimizer', element: <Optimizer /> },
      { path: '/storage', element: <Storage /> },
      { path: '/battery', element: <Battery /> },
      { path: '/mirror', element: <Mirror /> },
      { path: '/guardian', element: <Guardian /> },
      { path: '/screenshots', element: <Screenshots /> },
      { path: '/wifi', element: <Wifi /> },
      { path: '/updates', element: <Updates /> },
      { path: '/library', element: <Library /> },
      { path: '/sideloader', element: <Sideloader /> },
      { path: '/guides', element: <Guides /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}
