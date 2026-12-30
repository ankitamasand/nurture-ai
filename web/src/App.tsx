import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { TabBar } from './components/TabBar'
import { useStore } from './lib/useStore'
import { ActivityDetail } from './screens/ActivityDetail'
import { ArticleDetail } from './screens/ArticleDetail'
import { PlayDetail } from './screens/PlayDetail'
import { Blogs } from './screens/Blogs'
import { ChildForm } from './screens/ChildForm'
import { Explore } from './screens/Explore'
import { GuideDetail } from './screens/GuideDetail'
import { History } from './screens/History'
import { Home } from './screens/Home'
import { Profile } from './screens/Profile'
import { Thread } from './screens/Thread'
import { Welcome } from './screens/Welcome'

// Dev-only tool for approving books onto the shelf; not part of the production bundle
const BookReview = import.meta.env.DEV
  ? lazy(() => import('./screens/BookReview').then((m) => ({ default: m.BookReview })))
  : null

function Column({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg sm:shadow-[0_0_60px_rgba(42,37,71,0.12)]">{children}</div>
}

function WithTabs() {
  return (
    <>
      <div className="flex-1">
        <Outlet />
      </div>
      <TabBar />
    </>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const { state } = useStore()
  const { pathname } = useLocation()
  const ready = state.onboarded && state.children.length > 0

  if (BookReview && pathname === '/review/books') {
    return <Suspense fallback={null}><BookReview /></Suspense>
  }

  if (!ready) {
    return (
      <Column>
        <ScrollToTop />
        <Routes>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/child/new" element={<ChildForm />} />
          <Route path="*" element={<Navigate to="/welcome" replace />} />
        </Routes>
      </Column>
    )
  }

  return (
    <Column>
      <ScrollToTop />
      <Routes>
        <Route element={<WithTabs />}>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/explore/:tab" element={<Explore />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/history" element={<History />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="/ask/:id" element={<Thread />} />
        <Route path="/activity/:id" element={<ActivityDetail />} />
        <Route path="/guide/:id" element={<GuideDetail />} />
        <Route path="/blogs/:slug" element={<ArticleDetail />} />
        <Route path="/play/:id" element={<PlayDetail />} />
        <Route path="/child/new" element={<ChildForm />} />
        <Route path="/child/:id" element={<ChildForm />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Column>
  )
}
