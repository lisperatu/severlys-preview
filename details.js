// Each overview leads into three short readings. Engineering chapters include
// a concrete example of the interface, event or measurement being discussed.
const readings = {
  studio: {
    label: 'How we work',
    topics: [
      ['Show us a working day',
        'Maybe your team copies orders from email into a spreadsheet, then calls the warehouse to check stock. Walk us through one order. Together we can spot where a small piece of software would save the most time.'],
      ['Try the idea on screen',
        'We sketch the steps and make a version you can click through. You can try a tricky order, show it to a colleague and change the design before we build the whole thing.'],
      ['Put it to work',
        'We build the first useful part, connect it to the tools you already use and help your team get started. Once people use it day to day, their feedback guides what we improve next.']
    ]
  },
  applications: {
    label: 'One job, three apps',
    topics: [
      ['On the web',
        'Imagine a customer booking a repair. They open a link, choose a time and get a confirmation. Your team sees the appointment on the same calendar, without another round of emails.'],
      ['At a desk',
        'A dispatcher might plan a hundred visits a day. We can put the map and the schedule side by side, add keyboard shortcuts and make it easy to move a job when someone calls in sick.'],
      ['Out in the field',
        'On a phone, the technician needs the address, a checklist and a quick way to take a photo. We can keep the job available offline and send the notes back to the office when the signal returns.']
    ]
  },
  ai: {
    label: 'Inside the integration',
    topics: [
      ['Define the tool boundary',
        'An MCP server exposes a small set of typed tools to the assistant. For a support workflow, we scope each lookup to the signed-in user’s account and return only the fields needed to answer the question.',
        'lookup_order(order_id) → status, delivery_date'],
      ['Separate drafts from actions',
        'The model can propose a reply. The application stores a versioned draft, shows the source records and asks a person to approve the exact text. The send operation checks that approval against the draft version.',
        'draft → review → approve → send'],
      ['Evaluate real failure cases',
        'We replay representative conversations against known outcomes. Missing records, conflicting sources and requests outside the user’s permissions belong in the evaluation set alongside successful lookups.',
        'tool selection · grounded answers · refusals']
    ]
  },
  systems: {
    label: 'Follow an order',
    topics: [
      ['Give each operation an identity',
        'A checkout request can time out after the payment provider has accepted it. We persist an idempotency key for the payment attempt and reuse it on retries with a provider that supports deduplication.',
        'Idempotency-Key: order-4827-payment-1'],
      ['Publish committed changes',
        'A transactional outbox stores the order update and its event in one database transaction. A worker publishes committed events. Consumers track event IDs so a repeated delivery cannot reserve stock twice.',
        'order.paid → inventory.reserve → stock.reserved'],
      ['Trace the recovery path',
        'We propagate trace context across HTTP and queue boundaries. If a reservation stalls, operators can inspect the failed attempt, compare it with the payment record and replay the event after fixing the cause.',
        'trace ID · retry count · oldest pending event']
    ]
  },
  toolkit: {
    label: 'How we choose',
    topics: [
      ['Python & Common Lisp',
        'Python lets us test a model or data pipeline against representative inputs quickly. For a rules engine, Common Lisp lets us redefine a function in a running development session and inspect the result on the same data.',
        'prototype → replay fixtures → compare outputs'],
      ['Go & Rust',
        'For a service coordinating many network calls, we use Go contexts to propagate deadlines and cancellation. For a memory-sensitive parser, Rust lets us borrow slices of the input buffer and avoid copying each field.',
        'p99 latency · allocations per request · peak memory'],
      ['TypeScript',
        'We model interface states as discriminated unions. A view that reads the result must first handle loading and failure. At the network boundary, runtime validation checks that incoming data matches the expected shape.',
        'type State = Loading | Ready | Failed']
    ]
  }
};
