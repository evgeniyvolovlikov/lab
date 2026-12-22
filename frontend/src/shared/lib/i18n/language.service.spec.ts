import { TestBed } from '@angular/core/testing';

import { LanguageService } from './language.service';

describe('LanguageService', () => {
    const storage = document.defaultView!.localStorage;

    beforeEach(() => {
        storage.removeItem('lab.language');
    });

    afterEach(() => {
        TestBed.resetTestingModule();
        vi.restoreAllMocks();
        storage.removeItem('lab.language');
        document.documentElement.lang = 'en';
    });

    it('defaults to English and ignores unsupported saved languages', () => {
        storage.setItem('lab.language', 'unsupported');
        const service = TestBed.inject(LanguageService);
        expect(service.language()).toBe('en');
        expect(service.translate('page.dashboard')).toBe('Dashboard');
        expect(document.documentElement.lang).toBe('en');
    });

    it('restores a valid saved language', () => {
        storage.setItem('lab.language', 'ru');
        const service = TestBed.inject(LanguageService);
        expect(service.language()).toBe('ru');
        expect(service.translate('page.market')).toBe('Рынок');
        expect(document.documentElement.lang).toBe('ru');
    });

    it('changes and persists supported languages, ignoring invalid choices', () => {
        const service = TestBed.inject(LanguageService);
        service.setLanguage('zh-CN');
        expect(service.translate('page.portfolio')).toBe('投资组合');
        expect(document.documentElement.lang).toBe('zh-CN');
        expect(storage.getItem('lab.language')).toBe('zh-CN');
        service.setLanguage('unknown');
        expect(service.language()).toBe('zh-CN');
        service.setLanguage('en');
        expect(storage.getItem('lab.language')).toBe('en');
    });

    it('continues working if storage access is denied', () => {
        vi.spyOn(Object.getPrototypeOf(storage), 'getItem').mockImplementation(() => {
            throw new DOMException('Denied', 'SecurityError');
        });
        vi.spyOn(Object.getPrototypeOf(storage), 'setItem').mockImplementation(() => {
            throw new DOMException('Denied', 'SecurityError');
        });
        const service = TestBed.inject(LanguageService);
        expect(service.language()).toBe('en');
        service.setLanguage('ru');
        expect(service.language()).toBe('ru');
        expect(document.documentElement.lang).toBe('ru');
    });
});
