import type { Project, Asset, Action } from '../shared/types';
export function createProject(name?: string): Project;
export function validate(p: unknown): Project;
export function addAsset(p: Project, a: Omit<Asset,'id'>): Project;
export function apply(p: Project, a: Action): Project;
