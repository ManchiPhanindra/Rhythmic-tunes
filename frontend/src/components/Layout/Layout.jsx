import Sidebar from './Sidebar';
import Player from './Player';

const Layout = ({ children }) => {
  return (
    <div className="flex flex-col h-screen bg-dark">
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
      <Player />
    </div>
  );
};

export default Layout;
