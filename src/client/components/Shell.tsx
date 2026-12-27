import { ChartColumn, CircleHelp, Compass, HardDrive, Settings, User } from 'lucide-react'
import type { ReactNode } from 'react'
import logo from '../assets/datafy-logo.png'
import styles from './Shell.module.css'

/** Fleet Manager chrome. The navigation is decorative, so it isn't interactive. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <img src={logo} alt="Datafy" className={styles.logo} />
        </div>
        <ul className={styles.nav}>
          <li className={`${styles.navItem} ${styles.active}`}>
            <HardDrive size={18} aria-hidden />
            <span className={styles.label}>Fleet Manager</span>
          </li>
          <li className={styles.navItem}>
            <ChartColumn size={18} aria-hidden />
            <span className={styles.label}>Reports</span>
          </li>
          <li className={styles.navItem}>
            <Compass size={18} aria-hidden />
            <span className={styles.label}>Exploration</span>
            <span className={styles.beta}>Beta</span>
          </li>
          <li className={styles.navItem}>
            <Settings size={18} aria-hidden />
            <span className={styles.label}>Settings</span>
          </li>
          <li className={`${styles.navItem} ${styles.help}`}>
            <CircleHelp size={18} aria-hidden />
            <span className={styles.label}>Help</span>
          </li>
        </ul>
      </aside>
      <header className={styles.topbar}>
        <h1>Fleet Manager</h1>
        <span className={styles.date}>Assessment date: 11 Feb 2026</span>
        <span className={styles.account}>
          <span className={styles.avatar}>
            <User size={14} aria-hidden />
          </span>
          Automation
        </span>
      </header>
      <main className={styles.main}>
        <div className={styles.panel}>{children}</div>
      </main>
    </div>
  )
}
