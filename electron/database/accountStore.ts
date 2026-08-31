import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import { UserProfile } from '../types/ipc.js'
import { getProfileForIndex } from '../browser/profiles.js'

export interface StoredAccount {
  browserId: string
  index: number
  fullName: string
  username: string
  email: string
  password: string
  phone: string
  gender: 'Male' | 'Female'
  isLoggedIn: boolean
  updatedAt: string
}

export class AccountStore {
  private configDir: string
  private accountsFile: string
  private accounts: Map<string, StoredAccount> = new Map()

  constructor() {
    try {
      this.configDir = app.getPath('userData')
    } catch (e) {
      this.configDir = path.join(process.cwd(), '.mbc-data')
    }

    if (!fs.existsSync(this.configDir)) {
      fs.mkdirSync(this.configDir, { recursive: true })
    }

    this.accountsFile = path.join(this.configDir, 'accounts.json')
    this.loadFromDB()
  }

  private loadFromDB(): void {
    try {
      if (fs.existsSync(this.accountsFile)) {
        const raw = fs.readFileSync(this.accountsFile, 'utf-8')
        const data: StoredAccount[] = JSON.parse(raw)
        if (Array.isArray(data)) {
          data.forEach((acc) => {
            if (acc && acc.browserId) {
              this.accounts.set(acc.browserId, acc)
            }
          })
        }
      }
    } catch (e) {
      console.error('Failed to load accounts DB:', e)
    }
  }

  private saveToDB(): void {
    try {
      const data = Array.from(this.accounts.values())
      fs.writeFileSync(this.accountsFile, JSON.stringify(data, null, 2), 'utf-8')
    } catch (e) {
      console.error('Failed to save accounts DB:', e)
    }
  }

  public getAccountForBrowser(browserId: string, index: number): UserProfile {
    // Check if account already exists in DB
    if (this.accounts.has(browserId)) {
      const stored = this.accounts.get(browserId)!
      return {
        fullName: stored.fullName,
        username: stored.username,
        email: stored.email,
        password: stored.password,
        phone: stored.phone,
        gender: stored.gender
      }
    }

    // Otherwise generate new profile, save to DB, and return
    const generated = getProfileForIndex(index)
    const newAccount: StoredAccount = {
      browserId,
      index,
      ...generated,
      isLoggedIn: true,
      updatedAt: new Date().toISOString()
    }

    this.accounts.set(browserId, newAccount)
    this.saveToDB()
    return generated
  }

  public saveAccount(browserId: string, index: number, profile: UserProfile): void {
    const account: StoredAccount = {
      browserId,
      index,
      ...profile,
      isLoggedIn: true,
      updatedAt: new Date().toISOString()
    }
    this.accounts.set(browserId, account)
    this.saveToDB()
  }

  public saveBulkAccounts(lines: string[], totalBrowsers: number = 100): number {
    let count = 0
    for (let i = 0; i < totalBrowsers && i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue
      const parts = line.split(':')
      if (parts.length >= 2) {
        const email = parts[0].trim()
        const password = parts[1].trim()
        const fullName = parts[2] ? parts[2].trim() : email.split('@')[0]
        const username = email.split('@')[0]
        const browserId = `browser-${i + 1}`

        const account: StoredAccount = {
          browserId,
          index: i,
          fullName,
          username,
          email,
          password,
          phone: `+91 98${(250 + i) % 900} ${(10000 + i) % 90000}`,
          gender: 'Male',
          isLoggedIn: true,
          updatedAt: new Date().toISOString()
        }

        this.accounts.set(browserId, account)
        count++
      }
    }

    if (count > 0) {
      this.saveToDB()
    }
    return count
  }

  public getAllAccounts(): StoredAccount[] {
    return Array.from(this.accounts.values())
  }
}
