import { Routes, Route, NavLink } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SessionList } from './components/SessionList';
import { TaskList } from './components/TaskList';
import { ErrorDashboard } from './components/ErrorDashboard';

function App() {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "border-indigo-500 text-gray-900 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
      : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium";

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold">Claude Code Admin</h1>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <NavLink
                  to="/"
                  end
                  className={navLinkClass}
                >
                  Sessions
                </NavLink>
                <NavLink
                  to="/tasks"
                  className={navLinkClass}
                >
                  Tasks
                </NavLink>
                <NavLink
                  to="/errors"
                  className={navLinkClass}
                >
                  Errors
                </NavLink>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Routes>
          <Route path="/" element={<SessionList />} />
          <Route path="/tasks" element={<TaskList />} />
          <Route path="/errors" element={<ErrorDashboard />} />
        </Routes>
      </main>

      <Toaster
        position="bottom-right"
        toastOptions={{
          success: {
            duration: 3000,
            style: {
              background: '#10b981',
              color: '#fff',
            },
          },
          error: {
            duration: Infinity,
            style: {
              background: '#ef4444',
              color: '#fff',
            },
          },
        }}
      />
    </div>
  );
}

export default App;
