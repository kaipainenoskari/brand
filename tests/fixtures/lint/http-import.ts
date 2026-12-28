// Lint fixture: a network module the receipts command must never import.
import http from 'node:http';

export const server = http.createServer();
