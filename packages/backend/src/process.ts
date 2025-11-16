import type pino from 'pino';
import type { PythonShell } from 'python-shell';
import { logger } from '.';
import { TrainingPhase } from 'core';
import { ProcessMessage } from './api/http';

export const running: {
	id: string;
	shell: PythonShell;
	listeners: number;
	sublogger: pino.Logger;
	phase?: TrainingPhase;
	kill_after?: Date;
	messages: ProcessMessage[];
	started_at: Date;
}[] = [];

export function registerCleanup() {
	logger.info('Registering process cleanup interval');
	setInterval(() => {
		const now = new Date();
		const sublogger = logger.child({ name: 'Process Killer' });
		for (const process of running) {
			if (process.listeners > 0 && process.kill_after) {
				sublogger.warn(
					{ process_id: process.id },
					'Encountered process with listeners and kill_after, removing kill_after',
				);
				process.kill_after = undefined;
			}
			if (process.kill_after && process.kill_after < now) {
				sublogger.info({ process_id: process.id }, 'Killing process');
				process.shell.kill();
				running.splice(running.indexOf(process), 1);
			}
		}
	}, 1000);
}

export function getProcess(id: string) {
	return running.find(p => p.id === id);
}

export async function getProcessRetrying(
	id: string,
): Promise<ReturnType<typeof getProcess>> {
	const sleepTimes = [100, 200, 400, 800, 1600, 3200, 6400, 12800];

	for (const time of sleepTimes) {
		const process = getProcess(id);
		if (process) return process;

		logger.error({ pid: id }, 'Failed to get process, retrying');
		await new Promise(resolve => setTimeout(resolve, time));
	}
}

export function setProcessPhase(id: string, phase: TrainingPhase) {
	const process = getProcess(id);
	if (!process) return;
	process.phase = phase;
}

export function deleteProcess(id: string) {
	const process = getProcess(id);
	if (!process) return;
	process.shell.kill();
	running.splice(running.indexOf(process), 1);
}

export function createProcess(process: (typeof running)[number]) {
	running.push(process);
}

export function listProcesses() {
	return running;
}
