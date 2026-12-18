import {createRoot} from 'react-dom/client'
import './book.css'
createRoot(document.getElementById('root')!).render(<>
<aside className="spine"><div className="brand"><img src="./book.svg" alt=""/>Sprachraum</div></aside>
<div className="wrap"><main><div className="heading"><div className="kicker">Session 01</div><h1>Today</h1></div>
<section className="hero"><div className="heroArt"/><div className="heroText"><div className="kicker">First assessment</div><h2>A change of plans</h2><p>Tell a story in your own words. Handle an unexpected question.</p></div></section></main></div></>)
