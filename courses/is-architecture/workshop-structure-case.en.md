# Workshop · Choosing a structure

Keep [R1–R4](workshop-case.en.md) and the two runtime processes from the first module. The API acknowledges a saved request. A background dispatcher calls the provider. The comparison assumes one maintainership team, one release and a database that can commit a request and a dispatch job together.

Change S1. A web client lets a coordinator look up a request by number. The team plans a second client with the same goal. Which checks should the two clients share and where do those checks belong?

Failure S2. The provider is unavailable while a request is being created. The employee still needs a request number to proceed. On recovery, the dispatcher passes only the request number.

Review trigger S3. If a separate team takes ownership of sending and can demonstrate a need for independent releases, evaluate a separate service. Account for publication of the saved-request event, repeat processing and diagnosis of delays.

Compare the alternatives using observable results. Use `R-101` and `K-7`, the supplied roles and a fictional record.
