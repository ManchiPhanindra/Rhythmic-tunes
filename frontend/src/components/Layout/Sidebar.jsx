import { NavLink } from 'react-router-dom';
import { FaHome, FaSearch, FaHeart, FaPlus, FaMusic } from 'react-icons/fa';
import { BsCollectionPlay } from 'react-icons/bs';

const Sidebar = () => {
  const navItems = [
    { name: 'Home', icon: <FaHome className="w-5 h-5" />, path: '/' },
    { name: 'Search', icon: <FaSearch className="w-5 h-5" />, path: '/search' },
    { name: 'Your Library', icon: <BsCollectionPlay className="w-5 h-5" />, path: '/library' },
    { name: 'Liked Songs', icon: <FaHeart className="w-5 h-5" />, path: '/liked' },
    { name: 'Create Playlist', icon: <FaPlus className="w-5 h-5" />, path: '/create-playlist' },
  ];

  return (
    <div className="w-64 bg-gray-900 h-full flex flex-col p-4 space-y-6 border-r border-gray-800">
      <div className="flex items-center space-x-2 mb-8">
        <FaMusic className="text-2xl" style={{ color: '#1DB954' }} />
        <span className="text-xl font-bold text-white">Rhythmic Tunes</span>
      </div>
      
      <nav className="flex-1">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center space-x-3 p-3 rounded-md text-gray-300 hover:text-white transition-colors ${
                    isActive ? 'bg-gray-800 text-white' : 'hover:bg-gray-800'
                  }`
                }
              >
                {item.icon}
                <span className="font-medium">{item.name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      
      <div className="pt-4 border-t border-gray-800">
        <div className="text-xs text-gray-400 p-3">
          <p>© {new Date().getFullYear()} Rhythmic Tunes</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
