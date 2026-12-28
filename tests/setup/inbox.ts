const INBOX = "http://localhost:8025/api/v1";

export type InboxEmail = { Subject: string; HTML: string; Text: string };

/** Emails that Mailpit received for an address, newest first. */
export async function emailsTo(address: string): Promise<InboxEmail[]> {
  const query = encodeURIComponent(`to:"${address}"`);
  const { messages } = await (await fetch(`${INBOX}/search?query=${query}`)).json();
  return Promise.all(
    messages.map(async ({ ID }: { ID: string }) =>
      (await fetch(`${INBOX}/message/${ID}`)).json(),
    ),
  );
}

/** Waits until `count` emails have arrived, and returns the newest. */
export async function waitForEmail(address: string, count = 1): Promise<InboxEmail> {
  for (let attempt = 0; attempt < 100; attempt++) {
    const emails = await emailsTo(address);
    if (emails.length >= count) return emails[0]!;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("The email didn't arrive");
}

/** The link in an email. */
export function linkIn(email: InboxEmail): URL {
  const link = /https?:\/\/\S+token=\S+/.exec(email.Text)?.[0];
  if (!link) throw new Error("The email has no link");
  return new URL(link);
}
