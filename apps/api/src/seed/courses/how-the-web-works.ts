import type { SeedCourse } from '../types.js';

export const howTheWebWorks: SeedCourse = {
  slug: 'how-the-web-works',
  title: 'How the Web Works',
  subtitle:
    'Follow a single click from your browser to a server and back, and understand every step.',
  category: 'web-development',
  level: 'beginner',
  tags: ['web', 'internet', 'http', 'dns', 'https', 'browsers'],
  description: `Every day you open websites without thinking about what happens in between. This course follows **one click** on its journey: from the address you type, through the systems that find the right computer, to the conversation your browser has with it, and back to the page on your screen.

You don't need any technical background. Each lesson explains one idea in plain language, with everyday comparisons, and short quizzes help you check that it has stuck.

By the end, words like *server*, *DNS*, *HTTP* and *HTTPS* will no longer be mysterious, and you'll have a solid base for learning web development, working with developers, or simply understanding the technology you use every day.`,
  outcomes: [
    'Explain what happens between typing an address and seeing a page',
    'Describe the roles of browsers (clients) and servers',
    'Read a URL and name each of its parts',
    'Explain how DNS turns a name like example.com into an address',
    'Understand HTTP requests, responses and common status codes',
    'Know what HTTPS protects, and what it doesn’t',
  ],
  requirements: ['No technical knowledge needed', 'A computer or phone with a web browser'],
  audience: [
    'Curious beginners who want to understand the web',
    'Future developers looking for a solid foundation',
    'Designers, product people and marketers who work with developers',
  ],
  sections: [
    {
      title: 'The big picture',
      lessons: [
        {
          title: 'What happens when you open a website',
          type: 'article',
          isPreview: true,
          body: `Imagine you type **example.com** into your browser and press Enter. Less than a second later, a page appears. In that second, a surprising amount happens. This lesson gives you the whole journey at once; the rest of the course zooms into each step.

## The journey in five steps

1. **You ask.** Your browser reads the address you typed and works out what you want: the page at example.com.
2. **The browser finds the computer.** "example.com" is a name for humans. Computers find each other with numeric addresses, so your browser looks up the number that belongs to the name. This lookup is called **DNS**.
3. **The browser asks for the page.** It connects to that computer and sends a short, structured message: *"Please send me the page at /"*. This message follows a set of rules called **HTTP**.
4. **The server answers.** The computer at the other end, a **server**, prepares a response: a status ("OK, here it is") plus the page itself, written in **HTML**.
5. **The browser draws the page.** It reads the HTML, notices it also needs styles, images and scripts, asks for those too, and assembles everything on your screen.

## A restaurant comparison

| On the web | In a restaurant |
| --- | --- |
| You, in the browser | A guest |
| The address you type | The dish you name |
| DNS | Finding the restaurant's street address |
| HTTP request | Placing the order |
| Server | The kitchen |
| HTTP response | The plate arriving at your table |

## Why this matters

Almost every web problem you'll ever meet happens at one of these five steps. "Site can't be reached" is usually step 2 or 3. "404 Not Found" is step 4. A page that loads but looks broken is often step 5. Knowing the journey turns confusing errors into clues.

In the next lesson, we'll look more closely at the two main characters in this story: the **client** and the **server**.`,
        },
        {
          title: 'Clients and servers',
          type: 'article',
          body: `Every conversation on the web has two sides: one side **asks**, the other side **answers**.

- The side that asks is the **client**. Most of the time, that's your web browser (Chrome, Safari, Firefox, Edge). Apps on your phone are clients too.
- The side that answers is the **server**: a computer whose job is to wait for requests and respond to them, all day, every day.

## A server is just a computer

There's nothing magical about a server. It's a computer like yours, usually without a screen, sitting in a data center with fast, reliable internet and power. What makes it a server is the **program** it runs: software that listens for requests and sends back answers.

In fact, while developers build websites, their own laptop often plays the role of the server. The same machine can be a client and a server at the same time.

## One server, many clients

A popular website receives requests from thousands of clients at once. Each request is handled separately and quickly. The server doesn't "remember" you between requests by default. That's why websites use **cookies**: small notes the browser stores and sends back, so the server can recognize you on the next request (for example, to keep you signed in).

## Who does what?

| Client (browser) | Server |
| --- | --- |
| Shows pages and handles clicks | Stores data and applies rules |
| Runs code you can inspect | Runs code nobody else can see |
| Can't be trusted with secrets | Keeps secrets (passwords, payment keys) |

That last row is important. Anything sent to the browser can be read by the person using it. That's why sensitive decisions, such as "has this person paid?", must always be made on the server.

## Front end and back end

You'll often hear developers talk about the **front end** (the part running in the browser) and the **back end** (the part running on the server). A *full-stack* developer works on both. Now you know what those words point to.`,
        },
        {
          title: 'Check your understanding: the big picture',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'What does DNS do?',
                options: [
                  'It draws the page on your screen',
                  'It finds the numeric address that belongs to a name like example.com',
                  'It encrypts your password',
                  'It stores the website’s images',
                ],
                correct: [1],
                explanation:
                  'DNS works like an address book: it turns human-friendly names into the numeric addresses computers use to find each other.',
              },
              {
                prompt: 'In a normal visit to a website, which one is the client?',
                options: ['The data center', 'The web browser', 'The server', 'The DNS system'],
                correct: [1],
                explanation:
                  'The client is the side that asks. When you browse, that’s your web browser.',
              },
              {
                prompt: 'Why must a decision like "has this person paid?" be made on the server?',
                options: [
                  'Because servers are faster',
                  'Because browsers can’t do math',
                  'Because anything in the browser can be seen and changed by its user',
                  'Because the server has a bigger screen',
                ],
                correct: [2],
                explanation:
                  'Code and data in the browser are under the user’s control. Rules that protect money or private data must run where users can’t change them: on the server.',
              },
              {
                prompt: 'Why do websites use cookies?',
                options: [
                  'To make pages load images faster',
                  'So the server can recognize the same browser on its next request',
                  'To choose the page’s colors',
                  'To find the server’s address',
                ],
                correct: [1],
                explanation:
                  'Servers don’t remember clients between requests by default. A cookie is a small note the browser sends back, so the server can recognize it, for example to keep you signed in.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Finding a website',
      lessons: [
        {
          title: 'URLs, piece by piece',
          type: 'article',
          body: `A **URL** (Uniform Resource Locator) is the full address of something on the web. It looks like one long string, but it's made of parts, and each part has a job.

Take this example:

    https://shop.example.com:443/products/shoes?color=blue#reviews

| Part | In the example | What it means |
| --- | --- | --- |
| Scheme | https | The rules for the conversation (here: secure HTTP) |
| Host | shop.example.com | Which website to talk to |
| Port | 443 | Which "door" on that computer (usually hidden) |
| Path | /products/shoes | Which page or item on the website |
| Query | ?color=blue | Extra details for the request |
| Fragment | #reviews | A spot on the page to jump to |

## The host: subdomains and domains

Read the host **from right to left**:

- **com** is the *top-level domain*.
- **example** is the domain someone registered: **example.com**.
- **shop** is a *subdomain*, a section the owner created.

This matters for safety. In **example.com.login-help.net**, the real domain is *login-help.net*, not example.com. Scammers rely on people reading from left to right.

## Ports: usually invisible

A computer can run many programs that accept connections, each listening on a numbered **port**. Browsers use port **443** for HTTPS and **80** for HTTP automatically, so you rarely see a port. During development you'll often see addresses like *localhost:5173*, where the port is written because it isn't one of the defaults.

## Query and fragment

The **query** carries extra information: a search term, a filter, a page number. Many sites keep filters in the query so you can bookmark or share exactly what you're looking at.

The **fragment** (after #) is never sent to the server at all. The browser uses it to scroll to a section of the page.

## Try it

Look at the address bar of any site you use. Find the scheme, the domain, the path and, if there is one, the query.`,
        },
        {
          title: 'DNS: the internet’s address book',
          type: 'article',
          body: `Computers on the internet find each other with **IP addresses**: numbers such as 203.0.113.42 (or longer ones like 2001:db8::42 in the newer IPv6 format). Nobody wants to remember those. **DNS**, the *Domain Name System*, connects easy names to these numbers.

## How a lookup works

When your browser needs the address for **example.com**:

1. **Check nearby memory.** Your browser and your device remember recent answers for a while (this is called *caching*). If the answer is there, the lookup takes no time at all.
2. **Ask a resolver.** If not, your device asks a **DNS resolver**, usually run by your internet provider or a public service.
3. **The resolver works it out.** If the resolver doesn't know either, it asks step by step: first the *root* servers ("who handles .com?"), then the *.com* servers ("who handles example.com?"), and finally the domain's own **authoritative** server, which gives the real answer.
4. **The answer travels back**, and everyone along the way remembers it for a set time, called the **TTL** (time to live).

All this usually takes a few milliseconds, and most of the time step 1 or 2 already has the answer.

## DNS records

A domain's settings are stored as **records**. The most common:

| Record | Purpose |
| --- | --- |
| A / AAAA | The IP address (IPv4 / IPv6) for a name |
| CNAME | "This name is another name for…" |
| MX | Where email for the domain should be delivered |
| TXT | Text notes, often used to prove you own a domain |

## Why DNS changes take time

If a website moves to a new server, its owner updates the A record. But resolvers around the world may keep the old answer until its TTL runs out. That's why you sometimes hear "DNS changes can take a while to spread". The record itself changes instantly; the copies of it don't.

## When DNS goes wrong

A browser error like *"server IP address could not be found"* is a DNS problem: the name couldn't be turned into an address. The website itself may be perfectly fine.`,
        },
        {
          title: 'Watch: DNS resolution, step by step',
          type: 'video',
          isPreview: true,
          youtube: {
            videoId: '3EvjwlQ43_4',
            title: 'DNS Resolution, Step by Step',
            channel: 'Barry Brown',
            channelUrl: 'https://www.youtube.com/@profbbrown',
            license: 'cc-by',
            durationSec: 403,
          },
        },
        {
          title: 'Check your understanding: addresses and names',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'In https://blog.example.org/posts?page=2, which part is the path?',
                options: ['https', 'blog.example.org', '/posts', '?page=2'],
                correct: [2],
                explanation:
                  'The path says which page on the site you want: /posts. The ?page=2 part is the query.',
              },
              {
                prompt:
                  'Which domain does the address secure.example.com.verify-now.net really belong to?',
                options: [
                  'example.com',
                  'secure.example.com',
                  'verify-now.net',
                  'example.com.verify',
                ],
                correct: [2],
                explanation:
                  'Read the host from right to left: the registered domain is verify-now.net. Everything before it is a subdomain chosen by that domain’s owner, a common phishing trick.',
              },
              {
                prompt: 'Which parts of a URL are never sent to the server?',
                options: ['The path', 'The query', 'The fragment (after #)', 'The host'],
                correct: [2],
                explanation:
                  'The fragment stays in the browser, which uses it to jump to a spot on the page.',
              },
              {
                prompt:
                  'A website moved to a new server, but some people still reach the old one for a while. Why?',
                options: [
                  'Their browsers are broken',
                  'Resolvers keep old DNS answers until their TTL runs out',
                  'The website has two domains',
                  'HTTPS is slowing it down',
                ],
                correct: [1],
                explanation:
                  'DNS answers are cached around the world for the record’s TTL. Until those copies expire, some visitors get the old address.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Talking to servers',
      lessons: [
        {
          title: 'HTTP requests and responses',
          type: 'article',
          body: `Once your browser knows where the server is, it opens a connection and they talk using **HTTP**, the *HyperText Transfer Protocol*. A *protocol* is simply an agreed set of rules for a conversation.

HTTP conversations are always the same shape: the client sends a **request**, and the server sends back a **response**.

## A request

A request says *what* the client wants and *how*:

    GET /products/shoes HTTP/1.1
    Host: shop.example.com
    Accept: text/html
    Cookie: session=abc123

- **Method**: what kind of action. The most common are **GET** (read something), **POST** (send something new, such as a form), **PUT/PATCH** (change something) and **DELETE** (remove something).
- **Path**: which resource, here /products/shoes.
- **Headers**: extra information, one per line. Host says which website; Accept says what formats the browser understands; Cookie carries the browser's saved notes.
- **Body** (optional): data being sent, for example the fields of a sign-up form.

## A response

    HTTP/1.1 200 OK
    Content-Type: text/html
    Cache-Control: max-age=300

    <!doctype html> ...the page...

- **Status code**: a number that summarizes the result (next lesson).
- **Headers**: information about the response. Content-Type says what kind of data it is; Cache-Control says how long it may be reused.
- **Body**: the content itself: a page, an image, or data in a format such as **JSON**.

## One page, many requests

A single page usually needs dozens of requests: the HTML first, then stylesheets, scripts, fonts and images it refers to. Modern versions of HTTP (HTTP/2 and HTTP/3) can carry many of these over one connection at the same time, which is a big reason pages load faster than they used to.

## See it yourself

In most desktop browsers, press **F12** to open the developer tools, choose the **Network** tab, and reload a page. Each line is one request, with its method, status and size. It's the same conversation you've just read about.`,
        },
        {
          title: 'Watch: a request and its response',
          type: 'video',
          youtube: {
            videoId: 'S7CrMHOoKAs',
            title: 'HTTP request and response for cookies',
            channel: 'Chrome for Developers',
            channelUrl: 'https://www.youtube.com/@ChromeDevs',
            license: 'cc-by',
            durationSec: 386,
          },
        },
        {
          title: 'Status codes',
          type: 'article',
          body: `Every HTTP response starts with a three-digit **status code**. The first digit tells you the category:

| Range | Meaning | Think of it as |
| --- | --- | --- |
| 1xx | Informational | "Hold on…" |
| 2xx | Success | "Here you go." |
| 3xx | Redirection | "It's over there." |
| 4xx | Client error | "There's a problem with your request." |
| 5xx | Server error | "Something broke on our side." |

## The ones you'll meet most

- **200 OK**: everything worked.
- **201 Created**: something new was created, for example a new account.
- **204 No Content**: it worked, and there's nothing to send back.
- **301 Moved Permanently** / **302 Found**: the content lives at another address; the browser follows automatically.
- **304 Not Modified**: "the copy you already have is still good", which saves downloading it again.
- **400 Bad Request**: the request didn't make sense, for example a form with invalid data.
- **401 Unauthorized**: you need to sign in (despite the name, it's about *who you are*).
- **403 Forbidden**: you're signed in, but not allowed to do this.
- **404 Not Found**: there's nothing at this address.
- **429 Too Many Requests**: slow down. Sites use this to stop password guessing and abuse.
- **500 Internal Server Error**: the server hit an unexpected problem.
- **503 Service Unavailable**: the server is temporarily overloaded or under maintenance.

## Why the categories help

The first digit tells you **where to look**. A 4xx means the request should change: fix the address, sign in, correct the form. A 5xx means the problem is on the server, and the person using the site can't fix it; retrying later is the right advice.

## A tip for reading errors

401 versus 403 is a classic interview question. **401**: "I don't know who you are." **403**: "I know who you are, and the answer is no."`,
        },
        {
          title: 'HTTPS and the padlock',
          type: 'article',
          body: `Plain HTTP sends everything as readable text. Anyone between you and the server (on the same café Wi-Fi, or at a network provider) could read or even change it. **HTTPS** is HTTP inside an encrypted, verified connection, using a technology called **TLS** (*Transport Layer Security*).

## What HTTPS gives you

1. **Privacy (encryption).** The contents of requests and responses (pages, passwords, cookies) are scrambled so only your browser and the server can read them.
2. **Integrity.** Nobody in the middle can secretly change the data on its way.
3. **Authenticity.** You're really talking to the website named in the address, not an impostor.

## How the browser knows it's the real site

The server shows a **certificate**: a digital document that says "this public key belongs to example.com", signed by a **certificate authority** that browsers trust. Your browser checks the signature, the name and the expiry date before showing the padlock. If something doesn't match, you see a full-page warning. Take that warning seriously.

## The handshake, simplified

Before any HTTP is exchanged, browser and server do a quick **TLS handshake**: they agree on encryption methods, the server proves its identity with its certificate, and together they create secret keys for this connection only. Then the normal HTTP conversation happens inside that protected channel.

## What the padlock does *not* mean

The padlock says the **connection** is private and the site is who the address says it is. It says nothing about whether the site is **honest**. A phishing site at *paypa1-support.com* can have a perfectly valid certificate for *paypa1-support.com*. Always check the domain itself.

## Why everything uses HTTPS now

Browsers mark plain HTTP pages as "Not secure", many modern features only work over HTTPS, and free certificate services such as Let's Encrypt removed the cost. Today, HTTPS is simply the normal way to run a website.`,
        },
        {
          title: 'Final quiz: talking to servers',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt:
                  'Which HTTP method is normally used to read a page without changing anything?',
                options: ['POST', 'GET', 'DELETE', 'PATCH'],
                correct: [1],
                explanation:
                  'GET asks for something without changing it. POST, PATCH and DELETE change data on the server.',
              },
              {
                prompt:
                  'You are signed in, but the server answers that you are not allowed to open a page. Which status code fits best?',
                options: [
                  '401 Unauthorized',
                  '403 Forbidden',
                  '404 Not Found',
                  '500 Internal Server Error',
                ],
                correct: [1],
                explanation:
                  '403 means "I know who you are, but you may not do this". 401 means the server doesn’t know who you are yet.',
              },
              {
                prompt: 'Which statements about HTTPS are true? (Choose all that apply.)',
                kind: 'multiple',
                options: [
                  'It encrypts the data between browser and server',
                  'It proves the website is honest',
                  'It helps prove you are talking to the site named in the address',
                  'It stops data from being secretly changed on the way',
                ],
                correct: [0, 2, 3],
                explanation:
                  'HTTPS gives privacy, integrity and authenticity of the connection. It does not judge whether a site is honest: scam sites can have valid certificates too.',
              },
              {
                prompt:
                  'A server answers with status 503. What is the most sensible advice for a visitor?',
                options: [
                  'Check the spelling of the address',
                  'Sign in and try again',
                  'Try again a little later',
                  'Clear the browser’s cookies',
                ],
                correct: [2],
                explanation:
                  '5xx codes mean the problem is on the server. 503 is usually temporary (overload or maintenance), so retrying later is right.',
              },
            ],
          },
        },
      ],
    },
  ],
};
