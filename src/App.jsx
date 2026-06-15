import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './App.css'
import KioskPage from "./components/KioskPage"
import CounterPage from "./components/CounterPage"
import AdminPage from './components/AdminPage'

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"        element={<KioskPage/>} />
        <Route path="/counter" element={<CounterPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App