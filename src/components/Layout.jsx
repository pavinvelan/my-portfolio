import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import ScrollToTop from './helper/ScrollToTop'
import SilkLoop from './SilkLoop'

function Layout() {
  return (
    <div className="relative min-h-screen bg-white text-slate-900">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <SilkLoop
          className="silk-loop--portfolio"
          backgroundColor="#ffffff"
          colors={["#FF9FFC", "#5227FF"]}
          particles={1}
          grainSize={1.55}
          surfaceOpacity={0.96}
          speed={0.8}
          size={1.12}
          width={1}
          twist={1}
          billow={1}
          quality={1}
          interactive
        />
      </div>
      <main className="min-h-screen relative z-10 mx-auto px-4 sm:px-8 md:px-12 lg:max-w-[70rem] xl:max-w-[76rem] 2xl:max-w-[92rem] text-slate-900 overflow-x-clip">
        <Navbar />
        <Outlet />
        <ScrollToTop />
      </main>
      <Footer />
    </div>
  )
}

export default Layout
