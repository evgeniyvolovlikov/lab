import { HttpContextToken } from '@angular/common/http';

export const API_REQUEST = new HttpContextToken<boolean>(() => false);
