import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import { getProfileForIndex } from '../browser/profiles.js';
export class AccountStore {
    configDir;
    accountsFile;
    accounts = new Map();
    constructor() {
        try {
            this.configDir = app.getPath('userData');
        }
        catch (e) {
            this.configDir = path.join(process.cwd(), '.mbc-data');
        }
        if (!fs.existsSync(this.configDir)) {
            fs.mkdirSync(this.configDir, { recursive: true });
        }
        this.accountsFile = path.join(this.configDir, 'accounts.json');
        this.loadFromDB();
    }
    loadFromDB() {
        try {
            if (fs.existsSync(this.accountsFile)) {
                const raw = fs.readFileSync(this.accountsFile, 'utf-8');
                const data = JSON.parse(raw);
                if (Array.isArray(data)) {
                    data.forEach((acc) => {
                        if (acc && acc.browserId) {
                            this.accounts.set(acc.browserId, acc);
                        }
                    });
                }
            }
        }
        catch (e) {
            console.error('Failed to load accounts DB:', e);
        }
    }
    saveToDB() {
        try {
            const data = Array.from(this.accounts.values());
            fs.writeFileSync(this.accountsFile, JSON.stringify(data, null, 2), 'utf-8');
        }
        catch (e) {
            console.error('Failed to save accounts DB:', e);
        }
    }
    getAccountForBrowser(browserId, index) {
        // Check if account already exists in DB
        if (this.accounts.has(browserId)) {
            const stored = this.accounts.get(browserId);
            return {
                fullName: stored.fullName,
                username: stored.username,
                email: stored.email,
                password: stored.password,
                phone: stored.phone,
                gender: stored.gender
            };
        }
        // Otherwise generate new profile, save to DB, and return
        const generated = getProfileForIndex(index);
        const newAccount = {
            browserId,
            index,
            ...generated,
            isLoggedIn: true,
            updatedAt: new Date().toISOString()
        };
        this.accounts.set(browserId, newAccount);
        this.saveToDB();
        return generated;
    }
    saveAccount(browserId, index, profile) {
        const account = {
            browserId,
            index,
            ...profile,
            isLoggedIn: true,
            updatedAt: new Date().toISOString()
        };
        this.accounts.set(browserId, account);
        this.saveToDB();
    }
    saveBulkAccounts(lines, totalBrowsers = 100) {
        let count = 0;
        for (let i = 0; i < totalBrowsers && i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line)
                continue;
            const parts = line.split(':');
            if (parts.length >= 2) {
                const email = parts[0].trim();
                const password = parts[1].trim();
                const fullName = parts[2] ? parts[2].trim() : email.split('@')[0];
                const username = email.split('@')[0];
                const browserId = `browser-${i + 1}`;
                const account = {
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
                };
                this.accounts.set(browserId, account);
                count++;
            }
        }
        if (count > 0) {
            this.saveToDB();
        }
        return count;
    }
    getAllAccounts() {
        return Array.from(this.accounts.values());
    }
}
