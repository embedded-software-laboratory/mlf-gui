import type { Express } from 'express';
import { logger } from '..';
import { getProcessRetrying } from '../process';

export type ProcessMessage =
	| {
		kind: 'message';
		channel: 'stdout' | 'stderr';
		message: string;
	}
	| {
		kind: 'control';
		message: 'start' | 'stop';
	};

export function setup(app: Express) {
	app.get('/process/:id', async (req, res) => {
		const id = req.params.id;
		const sublogger = logger.child({
			name: 'Process Subscription',
			process_id: id,
		});
		sublogger.info('New process subscription');

		const process = await getProcessRetrying(id);
		if (!process) {
			sublogger.error('Process not found');
			res.status(404).send('Process not found');
			return;
		}

		process.listeners++;
		req.on('close', () => {
			sublogger.info('Process subscription closed');
			process.listeners--;
			if (process.listeners === 0) {
				const kill_after = new Date(Date.now() + 1000 * 30);
				sublogger.info({ kill_after }, 'No more listeners, marking for kill');
				if (process.kill_after && process.kill_after > kill_after) return;
				process.kill_after = kill_after;
			}
		});

		sublogger.debug('Sending headers');
		res.writeHead(200, {
			Connection: 'keep-alive',
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
		});

		function send(data: ProcessMessage) {
			sublogger.debug({ data }, 'Sending data');
			if (res.writableEnded) return;
			res.write(
				`id: ${Math.floor(Math.random() * 1000000)}\ndata: ${JSON.stringify(data)}\n\n`,
			);
			if (data.kind === 'control' && data.message === 'stop') res.end();
		}

		send({ kind: 'control', message: 'start' });

		for (const message of process.messages) {
			send(message);
		}

		sublogger.debug('Attaching listeners');
		process.shell.on('message', message =>
			send({ kind: 'message', channel: 'stdout', message }),
		);
		process.shell.on('close', () => send({ kind: 'control', message: 'stop' }));
		process.shell.on('error', err =>
			send({ kind: 'message', channel: 'stderr', message: err.message }),
		);
		process.shell.on('pythonError', err =>
			send({ kind: 'message', channel: 'stderr', message: err.message }),
		);
		process.shell.on('stderr', err =>
			send({ kind: 'message', channel: 'stderr', message: err }),
		);
		sublogger.debug('Listeners attached');
	});
}
