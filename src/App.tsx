import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plane, 
  MapPin, 
  Calendar, 
  Users, 
  Wallet, 
  Sparkles, 
  ChevronRight, 
  Map as MapIcon, 
  Camera, 
  Compass,
  Utensils,
  Mountain,
  LayoutDashboard,
  Clock,
  Settings,
  Plus,
  Search,
  Menu,
  X,
  Info,
  Ticket,
  Hotel,
  CheckCircle2,
  Loader2,
  Bell,
  Train,
  Bus,
  Car,
  Bike,
  Route,
  CloudSun,
  Sun,
  Moon,
  Receipt,
  History,
  Download,
  PartyPopper,
  AlertTriangle,
  RefreshCw,
  TrendingUp
} from 'lucide-react';
import Markdown from 'react-markdown';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  Legend
} from 'recharts';
import { 
  planTrip, 
  getMapRecommendations, 
  generateDestinationImage, 
  TripPreferences,
  TripPlanDay,
  TripPlanResponse
} from './services/geminiService';
import { cn } from './lib/utils';

type DashboardTab = 'overview' | 'tripPlan' | 'logistics' | 'map' | 'tips' | 'bookings';

interface BookingRecord {
  id: string;
  type: 'transport' | 'hotel';
  name: string;
  details: string;
  price: string;
  date: string;
  receiptId: string;
}

export default function App() {
  const [status, setStatus] = useState<'idle' | 'planning' | 'active'>('idle');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const [prefs, setPrefs] = useState<TripPreferences>({
    startingPoint: '',
    destination: '',
    travelDate: new Date().toISOString().split('T')[0],
    duration: 3,
    budgetAmount: 50000,
    interests: [],
    travelers: 2,
    preferredTransport: 'flight'
  });
  
  const [tripPlan, setTripPlan] = useState<TripPlanResponse | null>(null);
  const [mapData, setMapData] = useState<any>(null);
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<string>('');
  const [bookingStatus, setBookingStatus] = useState<Record<string, 'idle' | 'booking' | 'confirmed'>>({});
  const [notifications, setNotifications] = useState<{id: string, message: string, type: 'success' | 'info'}[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('trip_pilot_theme');
    return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  React.useEffect(() => {
    localStorage.setItem('trip_pilot_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const [confirmedBookings, setConfirmedBookings] = useState<BookingRecord[]>(() => {
    const saved = localStorage.getItem('trip_pilot_bookings');
    return saved ? JSON.parse(saved) : [];
  });

  React.useEffect(() => {
    localStorage.setItem('trip_pilot_bookings', JSON.stringify(confirmedBookings));
  }, [confirmedBookings]);

  const addNotification = (message: string, type: 'success' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(7);
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  const handleStartPlanning = async (e?: React.FormEvent, isReplan = false) => {
    if (e) e.preventDefault();
    if (!prefs.destination) return;
    
    setStatus('planning');
    setLoadingStatus(isReplan ? 'Re-optimizing your journey for budget...' : 'Coordinating your autonomous journey...');
    
    try {
      // Include history context for the AI
      const historyContext = confirmedBookings.length > 0 
        ? confirmedBookings.map(b => `${b.type}: ${b.name} (${b.price})`).join(', ')
        : undefined;

      // Parallelize ALL AI calls for maximum speed
      const [img, plan, maps] = await Promise.all([
        generateDestinationImage(prefs.destination),
        planTrip({ ...prefs, history: historyContext, isReplan }),
        getMapRecommendations(prefs.destination, prefs.interests[0] || 'top attractions')
      ]);
      
      setHeroImage(img);
      setTripPlan(plan);
      setMapData(maps);
      
      setStatus('active');
      setActiveTab('overview');
      
      if (isReplan) {
        addNotification('Trip re-planned successfully within budget!', 'success');
      }
    } catch (error) {
      console.error(error);
      alert('Failed to plan trip. Please try again.');
      setStatus('idle');
    }
  };

  const toggleInterest = (interest: string) => {
    setPrefs(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const resetTrip = () => {
    setStatus('idle');
    setPrefs({
      startingPoint: '',
      destination: '',
      travelDate: new Date().toISOString().split('T')[0],
      duration: 3,
      budgetAmount: 50000,
      interests: [],
      travelers: 2,
      preferredTransport: 'flight'
    });
  };

  const handleBooking = (id: string, type: 'transport' | 'hotel', name: string, details: string, price: string) => {
    setBookingStatus(prev => ({ ...prev, [id]: 'booking' }));
    setTimeout(() => {
      setBookingStatus(prev => ({ ...prev, [id]: 'confirmed' }));
      
      const newBooking: BookingRecord = {
        id: Math.random().toString(36).substring(7),
        type,
        name,
        details,
        price,
        date: new Date().toLocaleDateString(),
        receiptId: `REC-${Math.floor(100000 + Math.random() * 900000)}`
      };
      
      setConfirmedBookings(prev => [newBooking, ...prev]);
      addNotification(`Booking confirmed for ${name}! Receipt saved to history.`, 'success');
    }, 2000);
  };

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950 overflow-hidden font-sans transition-colors duration-300">
      {/* Notifications */}
      <div className="fixed top-6 right-6 z-[100] space-y-3 pointer-events-none">
        <AnimatePresence>
          {notifications.map((n) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.95 }}
              className={cn(
                "pointer-events-auto min-w-[300px] p-4 rounded-2xl shadow-xl flex items-center gap-4 border",
                n.type === 'success' 
                  ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-500/20 text-emerald-900 dark:text-emerald-100" 
                  : "bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                n.type === 'success' ? "bg-emerald-500 text-white" : "bg-sky-500 text-white"
              )}>
                {n.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">{n.type === 'success' ? 'Success' : 'Notification'}</p>
                <p className="text-xs opacity-80">{n.message}</p>
              </div>
              <button 
                onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))}
                className="p-1 hover:bg-black/5 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 opacity-40" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="bg-zinc-900 dark:bg-black text-white flex flex-col z-50 relative border-r border-white/5"
      >
        <div className="p-6 flex items-center justify-between">
          <div className={cn("flex items-center gap-3 overflow-hidden", !isSidebarOpen && "justify-center w-full")}>
            <div className="w-10 h-10 bg-sky-600 rounded-xl flex items-center justify-center shrink-0">
              <Plane className="w-6 h-6 text-white" />
            </div>
            {isSidebarOpen && (
              <span className="font-serif font-bold text-xl tracking-tight whitespace-nowrap">
                Trip <span className="text-sky-400 italic">Pilot</span>
              </span>
            )}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {status === 'active' ? (
            <>
              <SidebarItem 
                icon={LayoutDashboard} 
                label="Overview" 
                active={activeTab === 'overview'} 
                onClick={() => setActiveTab('overview')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={Calendar} 
                label="Trip Plan" 
                active={activeTab === 'tripPlan'} 
                onClick={() => setActiveTab('tripPlan')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={Ticket} 
                label="Logistics" 
                active={activeTab === 'logistics'} 
                onClick={() => setActiveTab('logistics')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={MapIcon} 
                label="Local Gems" 
                active={activeTab === 'map'} 
                onClick={() => setActiveTab('map')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={Info} 
                label="Travel Tips" 
                active={activeTab === 'tips'} 
                onClick={() => setActiveTab('tips')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={Receipt} 
                label="Bookings" 
                active={activeTab === 'bookings'} 
                onClick={() => setActiveTab('bookings')} 
                collapsed={!isSidebarOpen}
              />
            </>
          ) : (
            <SidebarItem 
              icon={Plus} 
              label="New Trip" 
              active={status === 'idle'} 
              onClick={resetTrip} 
              collapsed={!isSidebarOpen}
            />
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
          <SidebarItem 
            icon={Settings} 
            label="Settings" 
            onClick={() => {}} 
            collapsed={!isSidebarOpen}
          />
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-full mt-2 p-3 rounded-xl hover:bg-white/5 flex items-center justify-center transition-colors"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-8 shrink-0 z-40 transition-colors">
          <div className="flex items-center gap-4 text-zinc-400 dark:text-zinc-500">
            <Search className="w-4 h-4" />
            <span className="text-sm">Search destinations, activities...</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            {status === 'active' && (
              <button 
                onClick={resetTrip}
                className="text-sm font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                New Trip
              </button>
            )}
            <div className="w-8 h-8 rounded-full bg-zinc-200 border border-zinc-300" />
          </div>
        </header>

        {/* Viewport */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {status === 'idle' && (
              <motion.div 
                key="idle"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto"
              >
                <div className="mb-12">
                  <h1 className="text-4xl font-serif font-bold text-zinc-900 dark:text-zinc-50 mb-2">Welcome to Trip Auto Pilot</h1>
                  <p className="text-zinc-500 dark:text-zinc-400">Configure your next autonomous journey below.</p>
                </div>

                <form onSubmit={handleStartPlanning} className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                          <MapPin className="w-3 h-3" /> Starting Point
                        </label>
                        <input 
                          required
                          type="text"
                          placeholder="e.g. Hyderabad"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all dark:text-zinc-100"
                          value={prefs.startingPoint}
                          onChange={e => setPrefs({...prefs, startingPoint: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                          <MapPin className="w-3 h-3" /> Destination
                        </label>
                        <input 
                          required
                          type="text"
                          placeholder="e.g. Goa"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all dark:text-zinc-100"
                          value={prefs.destination}
                          onChange={e => setPrefs({...prefs, destination: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                          <Calendar className="w-3 h-3" /> Travel Date
                        </label>
                        <input 
                          required
                          type="date"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all dark:text-zinc-100"
                          value={prefs.travelDate}
                          onChange={e => setPrefs({...prefs, travelDate: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                          <Clock className="w-3 h-3" /> Duration (Days)
                        </label>
                        <input 
                          type="number"
                          min="1"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all dark:text-zinc-100"
                          value={prefs.duration}
                          onChange={e => setPrefs({...prefs, duration: parseInt(e.target.value)})}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                          <Users className="w-3 h-3" /> Travelers
                        </label>
                        <input 
                          type="number"
                          min="1"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all dark:text-zinc-100"
                          value={prefs.travelers}
                          onChange={e => setPrefs({...prefs, travelers: parseInt(e.target.value)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                          <Wallet className="w-3 h-3" /> Total Budget (INR)
                        </label>
                        <input 
                          required
                          type="number"
                          min="5000"
                          placeholder="e.g. 50000"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all dark:text-zinc-100"
                          value={prefs.budgetAmount}
                          onChange={e => setPrefs({...prefs, budgetAmount: parseInt(e.target.value) || 0})}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                        <Plane className="w-3 h-3" /> Preferred Transport
                      </label>
                      <div className="grid grid-cols-5 gap-2">
                        {[
                          { id: 'flight', icon: Plane, label: 'Flight' },
                          { id: 'train', icon: Train, label: 'Train' },
                          { id: 'bus', icon: Bus, label: 'Bus' },
                          { id: 'car', icon: Car, label: 'Personal Car' },
                          { id: 'bike', icon: Bike, label: 'Personal Bike' }
                        ].map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setPrefs({...prefs, preferredTransport: mode.id as any})}
                            className={cn(
                              "flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-1",
                              prefs.preferredTransport === mode.id 
                                ? "bg-sky-50 dark:bg-sky-900/20 border-sky-500 text-sky-600 dark:text-sky-400" 
                                : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-zinc-300 dark:hover:border-zinc-700"
                            )}
                          >
                            <mode.icon className="w-4 h-4" />
                            <span className="text-[7px] font-bold uppercase text-center leading-tight">{mode.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                        <Sparkles className="w-3 h-3" /> Interests
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'adventure', icon: Mountain, label: 'Adventure' },
                          { id: 'food', icon: Utensils, label: 'Food' },
                          { id: 'culture', icon: Compass, label: 'Culture' },
                          { id: 'relaxation', icon: Sparkles, label: 'Relax' },
                        ].map(({ id, icon: Icon, label }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => toggleInterest(id)}
                            className={cn(
                              "flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all",
                              prefs.interests.includes(id)
                                ? "bg-sky-600 border-sky-600 text-white"
                                : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                            )}
                          >
                            <Icon className="w-3 h-3" />
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4">
                      <button 
                        type="submit"
                        className="w-full bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white py-4 rounded-2xl font-bold hover:bg-zinc-800 dark:hover:bg-white transition-all shadow-lg shadow-zinc-200 dark:shadow-none flex items-center justify-center gap-2"
                      >
                        Launch Auto Pilot
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            )}

            {status === 'planning' && (
              <motion.div 
                key="planning"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center"
              >
                <div className="w-16 h-16 border-4 border-sky-100 dark:border-sky-900 border-t-sky-600 rounded-full animate-spin mb-6" />
                <h2 className="text-xl font-serif font-bold text-zinc-900 dark:text-zinc-50">{loadingStatus}</h2>
                <p className="text-zinc-400 dark:text-zinc-500 text-sm mt-2">Our AI is coordinating your logistics...</p>
              </motion.div>
            )}

            {status === 'active' && (
              <motion.div 
                key="active"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="max-w-6xl mx-auto"
              >
                {activeTab === 'overview' && (
                  <div className="space-y-8">
                    <div className="relative h-64 rounded-3xl overflow-hidden shadow-lg">
                      {heroImage && <img src={heroImage} className="w-full h-full object-cover" alt={prefs.destination} referrerPolicy="no-referrer" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-8">
                        <div>
                          <h1 className="text-4xl font-serif font-bold text-white mb-2">{prefs.destination}</h1>
                          <div className="flex gap-4 text-white/80 text-sm font-medium">
                            <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {prefs.duration} Days</span>
                            <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {prefs.travelers} People</span>
                            <span className="flex items-center gap-1"><Wallet className="w-4 h-4" /> ₹{prefs.budgetAmount}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <DashboardCard 
                        title="Next Activity" 
                        icon={Clock} 
                        className="md:col-span-1"
                      >
                        <div className="p-4 bg-sky-50 dark:bg-sky-900/20 rounded-2xl border border-sky-100 dark:border-sky-500/20">
                          <p className="text-xs font-bold text-sky-600 dark:text-sky-400 uppercase mb-1">Coming Up</p>
                          <p className="font-bold text-zinc-900 dark:text-zinc-100">Morning Exploration</p>
                          <p className="text-sm text-zinc-500 dark:text-zinc-400">Check your itinerary for details.</p>
                        </div>
                      </DashboardCard>

                      <DashboardCard 
                        title="Local Gems" 
                        icon={MapIcon} 
                        className="md:col-span-2"
                      >
                        <div className="flex gap-4 overflow-x-auto pb-2">
                           {mapData?.grounding?.slice(0, 3).map((chunk: any, i: number) => (
                            <a 
                              key={i}
                              href={chunk.maps?.uri}
                              target="_blank"
                              className="shrink-0 w-48 p-4 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-100 dark:border-zinc-800 hover:border-sky-200 dark:hover:border-sky-500 transition-all"
                            >
                              <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">{chunk.maps?.title}</p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Highly recommended</p>
                            </a>
                          ))}
                        </div>
                      </DashboardCard>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <DashboardCard title="Weather Forecast" icon={CloudSun}>
                        <div className="h-48 w-full mt-2">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={tripPlan?.seasonal_info.weather_data || []}>
                              <defs>
                                <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#27272a' : '#f4f4f5'} />
                              <XAxis 
                                dataKey="day" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 10, fill: isDarkMode ? '#71717a' : '#a1a1aa' }}
                              />
                              <YAxis 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 10, fill: isDarkMode ? '#71717a' : '#a1a1aa' }}
                                unit="°C"
                              />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: isDarkMode ? '#18181b' : '#fff', 
                                  border: 'none', 
                                  borderRadius: '12px',
                                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                                }}
                                itemStyle={{ color: '#0ea5e9', fontWeight: 'bold' }}
                              />
                              <Area 
                                type="monotone" 
                                dataKey="temp" 
                                stroke="#0ea5e9" 
                                strokeWidth={3}
                                fillOpacity={1} 
                                fill="url(#colorTemp)" 
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-4 p-3 bg-sky-50 dark:bg-sky-900/20 rounded-xl border border-sky-100 dark:border-sky-500/20">
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                            <span className="font-bold text-sky-600 dark:text-sky-400">Summary:</span> {tripPlan?.seasonal_info.weather}
                          </p>
                        </div>
                      </DashboardCard>

                      <DashboardCard title="Seasonal Events" icon={PartyPopper}>
                        <div className="space-y-4">
                          <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-100 dark:border-amber-500/20">
                            <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase mb-1">Local Happenings</p>
                            <ul className="space-y-2">
                              {tripPlan?.seasonal_info.events.map((event, i) => (
                                <li key={i} className="text-sm text-zinc-700 dark:text-zinc-300 flex items-start gap-2">
                                  <Sparkles className="w-3 h-3 text-amber-400 mt-1 shrink-0" />
                                  {event}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                            <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase mb-1">Packing Tips</p>
                            <p className="text-xs text-zinc-600 dark:text-zinc-400 italic">{tripPlan?.seasonal_info.packing_tips}</p>
                          </div>
                        </div>
                      </DashboardCard>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <DashboardCard title="Budget Allocation" icon={Wallet}>
                        <div className="h-48 w-full mt-2">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={[
                              { 
                                name: 'Bookings', 
                                value: tripPlan?.budget_breakdown?.filter(i => i.type === 'booking').reduce((acc, i) => acc + parseInt(i.amount.replace(/[^0-9]/g, '') || '0'), 0) || 0
                              },
                              { 
                                name: 'Expenses', 
                                value: tripPlan?.budget_breakdown?.filter(i => i.type === 'expense').reduce((acc, i) => acc + parseInt(i.amount.replace(/[^0-9]/g, '') || '0'), 0) || 0
                              }
                            ]}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#27272a' : '#f4f4f5'} />
                              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: isDarkMode ? '#71717a' : '#a1a1aa' }} />
                              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: isDarkMode ? '#71717a' : '#a1a1aa' }} />
                              <Tooltip 
                                cursor={{ fill: isDarkMode ? '#27272a' : '#f4f4f5' }}
                                contentStyle={{ 
                                  backgroundColor: isDarkMode ? '#18181b' : '#fff', 
                                  border: 'none', 
                                  borderRadius: '12px',
                                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                                }}
                              />
                              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                                <Cell fill="#0ea5e9" />
                                <Cell fill="#10b981" />
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-4 space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-zinc-400 uppercase font-bold tracking-widest">Total Estimated</span>
                            <span className="text-zinc-900 dark:text-zinc-50 font-bold text-lg">{tripPlan?.total_estimated_cost}</span>
                          </div>
                          {tripPlan && tripPlan.total_estimated_value > prefs.budgetAmount && (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-500/20 rounded-2xl"
                            >
                              <div className="flex items-start gap-3">
                                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-sm font-bold text-red-700 dark:text-red-400">Budget Exceeded!</p>
                                  <p className="text-xs text-red-600 dark:text-red-500 mt-1">
                                    The current plan is ₹{(tripPlan.total_estimated_value - prefs.budgetAmount).toLocaleString()} over your limit.
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </DashboardCard>

                      <DashboardCard title="Re-planning Agent" icon={RefreshCw}>
                        <div className="space-y-4">
                          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                            Our autonomous agent can re-optimize your trip based on your budget constraints or changing preferences.
                          </p>
                          <div className="p-4 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-8 h-8 bg-sky-100 dark:bg-sky-900/40 rounded-full flex items-center justify-center">
                                <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                              </div>
                              <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase">Budget Optimizer</p>
                            </div>
                            <button 
                              onClick={() => handleStartPlanning(undefined, true)}
                              className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-sky-900/20"
                            >
                              <RefreshCw className="w-4 h-4" />
                              Optimize for Budget
                            </button>
                          </div>
                          <p className="text-[10px] text-zinc-400 dark:text-zinc-500 text-center italic">
                            Agent will prioritize cost-effective transport and stays.
                          </p>
                        </div>
                      </DashboardCard>
                    </div>
                  </div>
                )}

                {activeTab === 'tripPlan' && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 bg-sky-50 dark:bg-sky-900/20 rounded-2xl text-sky-600 dark:text-sky-400">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <h2 className="text-3xl font-serif font-bold text-zinc-900 dark:text-zinc-50">Your Trip Plan</h2>
                    </div>

                    <div className="space-y-12">
                      {tripPlan?.days.map((day) => (
                        <div key={day.day} className="relative pl-8 border-l-2 border-zinc-200 dark:border-zinc-800 ml-4">
                          <div className="absolute -left-3 top-0 w-6 h-6 bg-sky-600 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-sky-200 dark:shadow-sky-900/20">
                            {day.day}
                          </div>
                          <div className="mb-6">
                            <h3 className="text-2xl font-serif font-bold text-zinc-900 dark:text-zinc-50">{day.theme}</h3>
                          </div>
                          <div className="grid grid-cols-1 gap-4">
                            {day.activities.map((activity, idx) => (
                              <div key={idx} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
                                  <div className="flex items-center gap-3">
                                    <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-xs font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {activity.time}
                                    </span>
                                    <h4 className="font-bold text-lg text-zinc-900 dark:text-zinc-100">{activity.title}</h4>
                                  </div>
                                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-full">
                                    Est. {activity.estimated_cost}
                                  </span>
                                </div>
                                <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">{activity.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'logistics' && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-12"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 bg-sky-50 dark:bg-sky-900/20 rounded-2xl text-sky-600 dark:text-sky-400">
                        <Ticket className="w-6 h-6" />
                      </div>
                      <h2 className="text-3xl font-serif font-bold text-zinc-900 dark:text-zinc-50">Logistics & Booking Agent</h2>
                    </div>

                    <section className="space-y-6">
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                        <Plane className="w-5 h-5 text-sky-600" /> Transport Options
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {tripPlan?.transport_options.map((option, i) => {
                          const status = bookingStatus[`transport-${i}`] || 'idle';
                          return (
                            <motion.div 
                              key={i} 
                              layout
                              initial={false}
                              animate={{ 
                                borderColor: status === 'confirmed' ? '#10b981' : isDarkMode ? '#27272a' : '#e4e4e7',
                                scale: status === 'booking' ? 0.98 : 1
                              }}
                              className={cn(
                                "bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all relative overflow-hidden",
                                status === 'confirmed' && "bg-emerald-50/30 dark:bg-emerald-900/10 shadow-emerald-100 dark:shadow-none"
                              )}
                            >
                              {status === 'confirmed' && (
                                <motion.div 
                                  initial={{ opacity: 0, y: -10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="absolute top-4 right-4 bg-emerald-500 text-white p-1 rounded-full"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </motion.div>
                              )}
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <span className="px-2 py-1 bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 text-[10px] font-bold uppercase rounded-md">
                                    {option.type}
                                  </span>
                                  <h4 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-1">{option.provider}</h4>
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{option.price}</p>
                                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{option.duration}</p>
                                </div>
                              </div>
                              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">{option.details}</p>
                              <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800 mb-4">
                                <p className="text-xs italic text-zinc-500 dark:text-zinc-400">"{option.recommendation_reason}"</p>
                              </div>

                              {option.type.toLowerCase().includes('flight') && (
                                <div className="grid grid-cols-2 gap-3 mb-6">
                                  <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1">Flight No.</p>
                                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{option.flight_number || 'N/A'}</p>
                                  </div>
                                  <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1">Baggage</p>
                                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{option.baggage_allowance || 'N/A'}</p>
                                  </div>
                                  <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1">Departure</p>
                                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{option.departure_time || 'N/A'}</p>
                                  </div>
                                  <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1">Arrival</p>
                                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{option.arrival_time || 'N/A'}</p>
                                  </div>
                                </div>
                              )}

                              {(option.type.toLowerCase().includes('car') || option.type.toLowerCase().includes('bike')) && (
                                <div className="space-y-3 mb-6">
                                  <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1 flex items-center gap-1">
                                      <Route className="w-3 h-3" /> Route Details
                                    </p>
                                    <p className="text-sm text-zinc-700 dark:text-zinc-300">{option.route_details || 'N/A'}</p>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                      <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1">Fuel Cost</p>
                                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{option.fuel_cost || 'N/A'}</p>
                                    </div>
                                    <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                      <p className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 mb-1">Extra Costs</p>
                                      <p className="text-sm font-bold text-amber-600 dark:text-amber-400">{option.extra_costs || 'N/A'}</p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              <button 
                                onClick={() => handleBooking(`transport-${i}`, 'transport', option.provider, option.details, option.price)}
                                disabled={status !== 'idle'}
                                className={cn(
                                  "w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 relative overflow-hidden",
                                  status === 'confirmed' 
                                    ? "bg-emerald-500 text-white cursor-default" 
                                    : status === 'booking'
                                      ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed"
                                      : "bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white hover:bg-zinc-800 dark:hover:bg-white active:scale-95"
                                )}
                              >
                                {status === 'booking' && (
                                  <motion.div 
                                    initial={{ x: '-100%' }}
                                    animate={{ x: '0%' }}
                                    transition={{ duration: 2, ease: "linear" }}
                                    className="absolute inset-0 bg-sky-500/10"
                                  />
                                )}
                                {status === 'confirmed' ? (
                                  <><CheckCircle2 className="w-4 h-4" /> Confirmed</>
                                ) : status === 'booking' ? (
                                  <><Loader2 className="w-4 h-4 animate-spin" /> Securing Ticket...</>
                                ) : (
                                  "Approve & Book"
                                )}
                              </button>
                            </motion.div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="space-y-6">
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                        <Hotel className="w-5 h-5 text-sky-600" /> Recommended Stays
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {tripPlan?.hotel_options.map((hotel, i) => {
                          const status = bookingStatus[`hotel-${i}`] || 'idle';
                          return (
                            <motion.div 
                              key={i} 
                              layout
                              initial={false}
                              animate={{ 
                                borderColor: status === 'confirmed' ? '#10b981' : isDarkMode ? '#27272a' : '#e4e4e7',
                                scale: status === 'booking' ? 0.98 : 1
                              }}
                              className={cn(
                                "bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all relative overflow-hidden",
                                status === 'confirmed' && "bg-emerald-50/30 dark:bg-emerald-900/10 shadow-emerald-100 dark:shadow-none"
                              )}
                            >
                              {status === 'confirmed' && (
                                <motion.div 
                                  initial={{ opacity: 0, y: -10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="absolute top-4 right-4 bg-emerald-500 text-white p-1 rounded-full"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </motion.div>
                              )}
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h4 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{hotel.name}</h4>
                                    <span className="text-xs font-bold text-amber-500">★ {hotel.rating}</span>
                                  </div>
                                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{hotel.price_per_night} / night</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{hotel.total_price}</p>
                                  <p className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold">Total Stay</p>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2 mb-4">
                                {hotel.amenities.map((amenity, idx) => (
                                  <span key={idx} className="px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-[10px] rounded-md">
                                    {amenity}
                                  </span>
                                ))}
                              </div>
                              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">{hotel.recommendation_reason}</p>
                              <button 
                                onClick={() => handleBooking(`hotel-${i}`, 'hotel', hotel.name, `Rating: ${hotel.rating}`, hotel.total_price)}
                                disabled={status !== 'idle'}
                                className={cn(
                                  "w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 relative overflow-hidden",
                                  status === 'confirmed' 
                                    ? "bg-emerald-500 text-white cursor-default" 
                                    : status === 'booking'
                                      ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed"
                                      : "bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white hover:bg-zinc-800 dark:hover:bg-white active:scale-95"
                                )}
                              >
                                {status === 'booking' && (
                                  <motion.div 
                                    initial={{ x: '-100%' }}
                                    animate={{ x: '0%' }}
                                    transition={{ duration: 2, ease: "linear" }}
                                    className="absolute inset-0 bg-sky-500/10"
                                  />
                                )}
                                {status === 'confirmed' ? (
                                  <><CheckCircle2 className="w-4 h-4" /> Confirmed</>
                                ) : status === 'booking' ? (
                                  <><Loader2 className="w-4 h-4 animate-spin" /> Reserving Room...</>
                                ) : (
                                  "Approve & Book"
                                )}
                              </button>
                            </motion.div>
                          );
                        })}
                      </div>
                    </section>
                  </motion.div>
                )}

                {activeTab === 'map' && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <div className="bg-white rounded-3xl p-8 border border-zinc-200 shadow-sm">
                      <h2 className="text-3xl font-serif font-bold mb-6">Local Recommendations</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {mapData?.grounding?.map((chunk: any, i: number) => (
                          <a 
                            key={i}
                            href={chunk.maps?.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group p-6 rounded-2xl bg-zinc-50 border border-zinc-100 hover:border-sky-500 hover:bg-white transition-all shadow-sm"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-bold text-zinc-900 group-hover:text-sky-600 transition-colors">
                                {chunk.maps?.title}
                              </h4>
                              <MapIcon className="w-4 h-4 text-zinc-300 group-hover:text-sky-500" />
                            </div>
                            <p className="text-sm text-zinc-500">
                              Tap to view details, reviews, and directions on Google Maps.
                            </p>
                          </a>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'tips' && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white rounded-3xl p-8 border border-zinc-200 shadow-sm"
                  >
                    <h2 className="text-3xl font-serif font-bold mb-8">Expert Travel Advice</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        { title: "Local Etiquette", desc: "Research local customs and dress codes for religious sites to show respect." },
                        { title: "Smart Packing", desc: "Pack moisture-wicking layers and broken-in hiking boots for your excursions." },
                        { title: "Dining Secrets", desc: "Follow the locals! The best authentic meals are often found in busy side-street stalls." },
                        { title: "Connectivity", desc: "Download offline maps for the city to navigate easily without relying on constant data." },
                        { title: "Safety First", desc: "Keep digital and physical copies of your passport and travel insurance in separate locations." },
                        { title: "Budget Hack", desc: "Look for 'Free Walking Tours' and use public transit passes for significant savings." }
                      ].map((tip, i) => (
                        <div key={i} className="p-6 rounded-2xl bg-zinc-50 border border-zinc-100">
                          <h4 className="font-bold text-zinc-900 mb-2 flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            {tip.title}
                          </h4>
                          <p className="text-zinc-600 text-sm leading-relaxed">{tip.desc}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'bookings' && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl text-emerald-600 dark:text-emerald-400">
                          <History className="w-6 h-6" />
                        </div>
                        <h2 className="text-3xl font-serif font-bold text-zinc-900 dark:text-zinc-50">Booking History & Receipts</h2>
                      </div>
                      <button 
                        onClick={() => {
                          if(confirm('Are you sure you want to clear your booking history?')) {
                            setConfirmedBookings([]);
                            addNotification('History cleared successfully', 'info');
                          }
                        }}
                        className="text-xs font-bold text-zinc-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 transition-colors"
                      >
                        Clear History
                      </button>
                    </div>

                    {confirmedBookings.length === 0 ? (
                      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-12 border border-zinc-200 dark:border-zinc-800 shadow-sm text-center">
                        <div className="w-16 h-16 bg-zinc-50 dark:bg-zinc-950 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Receipt className="w-8 h-8 text-zinc-300 dark:text-zinc-700" />
                        </div>
                        <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">No bookings yet</h3>
                        <p className="text-zinc-500 dark:text-zinc-400">Your confirmed tickets and receipts will appear here.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-6">
                        {confirmedBookings.map((booking) => (
                          <div key={booking.id} className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col md:flex-row">
                            <div className={cn(
                              "w-full md:w-48 p-8 flex flex-col items-center justify-center text-white",
                              booking.type === 'transport' ? "bg-sky-600" : "bg-emerald-600"
                            )}>
                              {booking.type === 'transport' ? <Plane className="w-8 h-8 mb-2" /> : <Hotel className="w-8 h-8 mb-2" />}
                              <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">{booking.type}</span>
                            </div>
                            <div className="flex-1 p-8">
                              <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
                                <div>
                                  <h3 className="text-2xl font-serif font-bold text-zinc-900 dark:text-zinc-50">{booking.name}</h3>
                                  <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">{booking.details}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{booking.price}</p>
                                  <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">Booked on {booking.date}</p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between pt-6 border-t border-zinc-100 dark:border-zinc-800">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Receipt ID:</span>
                                  <span className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">{booking.receiptId}</span>
                                </div>
                                <button className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-sm hover:underline">
                                  <Download className="w-4 h-4" />
                                  Download PDF
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon: Icon, label, active, onClick, collapsed }: { 
  icon: any, 
  label: string, 
  active?: boolean, 
  onClick: () => void,
  collapsed?: boolean
}) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-3 rounded-xl transition-all group",
        active 
          ? "bg-sky-600 text-white shadow-lg shadow-sky-900/20" 
          : "text-zinc-400 hover:bg-white/5 hover:text-white dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-300",
        collapsed && "justify-center"
      )}
    >
      <Icon className={cn("w-5 h-5 shrink-0", active ? "text-white" : "group-hover:text-sky-400")} />
      {!collapsed && <span className="font-medium whitespace-nowrap">{label}</span>}
    </button>
  );
}

function DashboardCard({ title, icon: Icon, children, className }: { 
  title: string, 
  icon: any, 
  children: React.ReactNode,
  className?: string 
}) {
  return (
    <div className={cn("bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors", className)}>
      <div className="flex items-center gap-2 mb-4 text-zinc-400 dark:text-zinc-500">
        <Icon className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-widest">{title}</span>
      </div>
      {children}
    </div>
  );
}
