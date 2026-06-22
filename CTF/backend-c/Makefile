CC = gcc
PG_INCLUDE = "C:/Program Files/PostgreSQL/16/include"
PG_LIB = "C:/Program Files/PostgreSQL/16/lib"

CFLAGS = -Wall -I$(PG_INCLUDE)
LDFLAGS = -L$(PG_LIB) -lpq
LIBS = -lpq
SRC = src/main.c src/db.c src/game.c src/challenges.c src/tokens.c
OUT = ctf_engine

all:
	$(CC) $(CFLAGS) $(SRC) -o $(OUT) $(LDFLAGS) $(LIBS)

clean:
	rm -f $(OUT)