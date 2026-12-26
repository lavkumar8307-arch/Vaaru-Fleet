import { getStore } from "../data/store.js";
import type { Message, MessageSender, Role } from "../models/types.js";
import { randomUUID } from "node:crypto";

const MAX_MESSAGE_LENGTH = 500;

/**
 * Returns true if the given user may read and post messages on a job.
 */
export function canAccessJob(jobId: string, role: Role, userId: string): boolean {
  const job = getStore().jobs.get(jobId);
  if (!job) {
    return false;
  }

  if (role === "admin") {
    return true;
  }

  if (role === "driver") {
    return job.assignedDriverId === userId;
  }

  if (role === "customer") {
    // TODO: link customers to jobs in the data files
    return true;
  }

  return false;
}

/**
 * Returns the messages for a job in posting order, or null if the user cannot access the job.
 */
export function listMessages(
  jobId: string,
  role: Role,
  userId: string,
): Message[] | null {
  if (!canAccessJob(jobId, role, userId)) {
    return null;
  }
  return getStore().messages.get(jobId) ?? [];
}

/**
 * Posts a message on a job. Returns the stored message, or an error object if
 * the user is not allowed to post or the text is invalid.
 */
export function postMessage(input: {
  jobId: string;
  role: Role;
  userId: string;
  text: string;
}): Message | { error: { code: string; message: string } } {
  const { jobId, role, userId } = input;

  if (!canAccessJob(jobId, role, userId) || role === "admin") {
    return {
      error: { code: "FORBIDDEN", message: "You are not part of this job" },
    };
  }

  const text = input.text.trim();
  if (text.length === 0 || text.length > MAX_MESSAGE_LENGTH) {
    return {
      error: {
        code: "INVALID_MESSAGE",
        message: "Message must be 1 to 500 characters",
      },
    };
  }

  const sender: MessageSender = role === "driver" ? "driver" : "customer";

  const message: Message = {
    id: randomUUID(),
    jobId,
    sender,
    text,
    timestamp: new Date().toISOString(),
  };

  const store = getStore();
  const existing = store.messages.get(jobId);
  if (existing) {
    existing.push(message);
  } else {
    store.messages.set(jobId, [message]);
  }

  return message;
}


