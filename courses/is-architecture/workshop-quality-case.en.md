# Workshop · Quality and failure

Continue the [workshop request service](workshop-case.en.md), its [integration contract](workshop-interface-case.en.md) and its [data model](workshop-state-case.en.md). Storage and dispatch stay separate. Choose an observable quality criterion, verify the access boundaries and decide what to do when sending fails.

| ID | Lab scenario rule |
| --- | --- |
| R8 | In the given window, at least 90% of eligible registration attempts return a number and allow an authorized reader to retrieve the saved request within 200 ms inclusive. A well-formed employee request is eligible even if the service later fails internally. Time runs from the start of registration to successful readback. |
| R9 | Dispatch failure leaves the request readable. An explicit rejection before acceptance allows at most three attempts at minutes 0, 5 and 15 on the model clock, starting at commit. An uncertain result stops automatic retries and sends the case for reconciliation. The job stays `PENDING` until acceptance is acknowledged. |
| R10 | The coordinator reads the request under the module 3 contract. The model read log keeps only the event type and outcome. The provider receives only the request number. Check the age of an unresolved dispatch separately. At 20 minutes or more, the operator checks the provider and the job. |

The thresholds and intervals are lab inputs. They are neither measured performance figures nor commitments to users. Record an empty sample as “no data”.

Use three provider outcomes in the lab. Explicit rejection before acceptance allows another attempt. Receiving an acknowledgement changes the job to `ACCEPTED`. If the acknowledgement is lost, acceptance may already have happened. Reconcile the outcome first because [I7](artifacts/interface-lab-example.en.md) showed the risk of a duplicate effect. Follow the steps on paper or run the local model with scripted observations. Neither option calls a network service.
