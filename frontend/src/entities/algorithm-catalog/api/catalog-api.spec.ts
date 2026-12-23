import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { firstValueFrom } from 'rxjs';

import { CatalogApi } from './catalog-api';

describe('CatalogApi identifier validation', () => {
    it('rejects invalid identifiers before issuing requests', async () => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        const api = TestBed.inject(CatalogApi);
        const id = '../bad';
        const topic = {
            title: 'Example',
            summary: '',
            theory: '',
            implementation: '',
            timeComplexity: '',
            spaceComplexity: '',
            type: 'algorithm',
            status: 'draft',
            categoryIds: ['arrays'],
        } as const;
        await expect(firstValueFrom(api.topic(id))).rejects.toThrow();
        await expect(firstValueFrom(api.updateTopic(id, topic))).rejects.toThrow();
        await expect(firstValueFrom(api.changeTopicStatus(id, 'draft'))).rejects.toThrow();
        await expect(firstValueFrom(api.deleteTopic(id))).rejects.toThrow();
        await expect(
            firstValueFrom(api.updateCategory(id, { name: 'Name', description: '' })),
        ).rejects.toThrow();
        await expect(firstValueFrom(api.deleteCategory(id))).rejects.toThrow();
    });
});
