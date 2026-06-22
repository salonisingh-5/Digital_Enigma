#ifndef GAME_H
#define GAME_H

#include <libpq-fe.h>

typedef struct {
    int player_id;
    char username[50];
    int tokens;
    int total_score;
} Player;

typedef struct {
    int challenge_id;
    char zone[20];
    char title[100];
    int difficulty;
    int base_points;
    int token_cost;
} Challenge;

typedef struct {
    int success;
    int points_earned;
    int tokens_earned;
    char message[256];
} SubmitResult;

Player*       game_get_player(PGconn *conn, int player_id);
Challenge*    game_get_challenge(PGconn *conn, int challenge_id);
SubmitResult* game_submit_flag(PGconn *conn, int player_id, int challenge_id, const char *flag);
int           game_get_leaderboard(PGconn *conn, int limit);
void          game_free_player(Player *p);
void          game_free_challenge(Challenge *c);
void          game_free_result(SubmitResult *r);

#endif