from django.db import models


class Gameweek(models.Model):
    id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=50)
    deadline_time = models.DateTimeField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    is_finished = models.BooleanField(default=False)
    average_entry_score = models.IntegerField(default=0)
    highest_score = models.IntegerField(default=0)

    def __str__(self):
        return self.name


class PremTeam(models.Model):
    id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=100)
    short_name = models.CharField(max_length=10)
    strength_overall_home = models.IntegerField(default=0)
    strength_overall_away = models.IntegerField(default=0)
    strength_attack_home = models.IntegerField(default=0)
    strength_attack_away = models.IntegerField(default=0)
    strength_defence_home = models.IntegerField(default=0)
    strength_defence_away = models.IntegerField(default=0)

    def __str__(self):
        return self.name


class Player(models.Model):
    POSITION_GK = 1
    POSITION_DEF = 2
    POSITION_MID = 3
    POSITION_FWD = 4

    id = models.IntegerField(primary_key=True)
    first_name = models.CharField(max_length=100)
    second_name = models.CharField(max_length=100)
    web_name = models.CharField(max_length=100)
    team = models.ForeignKey(PremTeam, on_delete=models.CASCADE, related_name='players')
    position = models.IntegerField()  # 1=GK, 2=DEF, 3=MID, 4=FWD
    now_cost = models.IntegerField()  # stored as tenths (e.g. 101 = £10.1m)
    total_points = models.IntegerField(default=0)
    form = models.FloatField(default=0.0)
    selected_by_percent = models.FloatField(default=0.0)
    transfers_in_event = models.IntegerField(default=0)
    transfers_out_event = models.IntegerField(default=0)
    ict_index = models.FloatField(default=0.0)
    influence = models.FloatField(default=0.0)
    creativity = models.FloatField(default=0.0)
    threat = models.FloatField(default=0.0)
    goals_scored = models.IntegerField(default=0)
    assists = models.IntegerField(default=0)
    clean_sheets = models.IntegerField(default=0)
    bonus = models.IntegerField(default=0)
    minutes = models.IntegerField(default=0)
    goals_conceded = models.IntegerField(default=0)
    saves = models.IntegerField(default=0)
    yellow_cards = models.IntegerField(default=0)
    red_cards = models.IntegerField(default=0)
    own_goals = models.IntegerField(default=0)
    penalties_saved = models.IntegerField(default=0)
    penalties_missed = models.IntegerField(default=0)

    def __str__(self):
        return self.web_name

    @property
    def price(self):
        return self.now_cost / 10


class Fixture(models.Model):
    id = models.IntegerField(primary_key=True)
    gameweek = models.ForeignKey(Gameweek, on_delete=models.CASCADE, related_name='fixtures')
    home_team = models.ForeignKey(PremTeam, on_delete=models.CASCADE, related_name='home_fixtures')
    away_team = models.ForeignKey(PremTeam, on_delete=models.CASCADE, related_name='away_fixtures')
    team_h_difficulty = models.IntegerField()
    team_a_difficulty = models.IntegerField()
    kickoff_time = models.DateTimeField(null=True, blank=True)
    finished = models.BooleanField(default=False)
    team_h_score = models.IntegerField(null=True, blank=True)
    team_a_score = models.IntegerField(null=True, blank=True)
    is_blank = models.BooleanField(default=False)
    is_double = models.BooleanField(default=False)

    def fdr_for_team(self, team_id):
        if self.home_team_id == team_id:
            return self.team_h_difficulty
        return self.team_a_difficulty


class PlayerHistory(models.Model):
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name='history')
    gameweek = models.ForeignKey(Gameweek, on_delete=models.CASCADE, related_name='player_histories')
    total_points = models.IntegerField(default=0)
    minutes = models.IntegerField(default=0)
    goals_scored = models.IntegerField(default=0)
    assists = models.IntegerField(default=0)
    clean_sheets = models.IntegerField(default=0)
    bonus = models.IntegerField(default=0)
    value = models.IntegerField(default=0)
    goals_conceded = models.IntegerField(default=0)
    saves = models.IntegerField(default=0)
    yellow_cards = models.IntegerField(default=0)
    red_cards = models.IntegerField(default=0)
    own_goals = models.IntegerField(default=0)
    penalties_saved = models.IntegerField(default=0)
    penalties_missed = models.IntegerField(default=0)

    class Meta:
        unique_together = ('player', 'gameweek')
