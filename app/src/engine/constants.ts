/** The one network students see. Times are in nanoseconds, sizes in bytes, rates in bytes per nanosecond. */
export const HOSTS = 32;
export const LEAVES = 4;
export const SPINES = 8;
export const HOSTS_PER_LEAF = HOSTS / LEAVES;

export const PAYLOAD = 4096;
export const PACKET = 4150;
/** What is left of a packet after a switch cuts its payload. */
export const HEADER = 64;

export const LINK_RATE = 12.5; // 100 Gb/s
export const LINK_LATENCY = 1000;

/** Queue limits at full speed. A slower spine gets proportionally smaller queues. */
export const QUEUE_CAPACITY = 120_350;
export const MARK_FROM = 24_900;
export const MARK_ALWAYS = 99_600;

export const BASE_RTT = 9348.48;
export const TARGET_DELAY = BASE_RTT * 0.75;
export const TIMEOUT = 72_768;
/** 1.5 times what fills the path: the starting window, and its upper limit. */
export const MAX_WINDOW = 175_284;

/** With grouped reports, a clean ACK is sent once per this many bytes (about four packets). */
export const REPORT_GROUP = 16_384;
export const FREEZE_TIME = 10_000_000;
export const DEFAULT_CARDS = 256;
