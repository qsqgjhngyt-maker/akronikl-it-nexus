# Workshop request service

A workshop employee files a repair request for training equipment. A coordinator looks up the request by number and assigns the work. In the first version, the team owns the web interface, request registration and lookup, the data store and notification sending. A separate provider operates the notification service. Deployment topology and cloud selection are outside this module.

Use fictional requests. `A-17` and `A-18` are training equipment codes. Use the fictitious accounts `staff-a` and `staff-b`. In the exercises, `K-7` is an operation key that a client can reuse after losing a response. Its scope is one account.

| ID | Requirement and observable result |
| --- | --- |
| R1 | A saved request receives a number. The coordinator can look it up by number after refreshing the page. |
| R2 | Repeating a key with the same account and request data returns the original number. A different request with the same account and key is explicitly rejected. Another employee may use the same key. For these exercises compare the equipment code and the description as supplied. |
| R3 | A provider outage leaves the request saved. The notification stays pending until the provider acknowledges acceptance. Acceptance tells us nothing about whether someone read it. |
| R4 | Only the request number is sent to the provider from the request data. Equipment codes and descriptions stay within the service. |

Test the design with a paper model or a spreadsheet. The labels “saved”, “pending” and “accepted by provider” describe intended behavior. Record your verification method and what you actually observed while walking through the model.
