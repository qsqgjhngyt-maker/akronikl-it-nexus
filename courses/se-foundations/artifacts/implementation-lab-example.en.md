# Review. The first executable Service Desk increment

The CLI checks synthetic actor context and JSON before it connects to the file. The store.register function begins a transaction, checks the employee and looks for the existing employee–key pair. Matching equipment and description return the saved number. Different fields yield key_conflict. A new request checks the equipment, allocates a teaching number and writes both records. A new number becomes the result after the transaction exits successfully.

| Observation | Actual reference run | Evidence |
| --- | --- | --- |
| Valid JSON followed by lookup in another process | registered, R-101, then found with the original fields | R1, persistence after exit |
| Exact replay and conflict | replay with R-101, then key_conflict with no new number | R2, original fields retained |
| Two negative write controls | A second INSERT failure gave storage_error. A live reader blocked COMMIT and the connection rolled back. Both cases left zero requests and zero jobs | R1, atomic file storage |
| Simulated refusal and uncertain outcome | REJECTED_BEFORE_ACCEPTANCE and UNKNOWN are distinct. The request remains available and dispatch stays PENDING | R3 in a local simulation |
| Projection | payload contains requestNumber only | R4, field-set check |

Download the engineering sources after your attempt. Compare register with your implementation and run both suites in separate directories. For a tool booking system, change the domain while retaining a transaction boundary. Check whether the booking and reminder job save together. Record this run as independent evidence alongside the Service Desk result.
