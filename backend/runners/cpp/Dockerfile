FROM gcc:14-bookworm

RUN useradd -m runner
COPY run.sh /usr/local/bin/run.sh
RUN chmod +x /usr/local/bin/run.sh

WORKDIR /sandbox/workspace
ENTRYPOINT ["/usr/local/bin/run.sh"]
