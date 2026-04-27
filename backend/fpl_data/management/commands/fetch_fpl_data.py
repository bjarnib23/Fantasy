from django.core.management.base import BaseCommand
from fpl_data.fetcher import get_bootstrap, get_fixtures, get_player_summary
from fpl_data.models import Gameweek, PremTeam, Player, Fixture, PlayerHistory


class Command(BaseCommand):
    help = 'Fetch latest FPL data and sync to database'

    def add_arguments(self, parser):
        parser.add_argument('--no-history', action='store_true', help='Skip player history sync')

    def handle(self, *args, **options):
        self.stdout.write('Fetching bootstrap data...')
        data = get_bootstrap()

        self._sync_gameweeks(data['events'])
        self._sync_teams(data['teams'])
        self._sync_players(data['elements'])
        self._sync_fixtures()
        if not options['no_history']:
            self._sync_player_histories(data['elements'])

        self.stdout.write(self.style.SUCCESS('FPL data sync complete'))

    def _sync_gameweeks(self, events):
        for event in events:
            Gameweek.objects.update_or_create(
                id=event['id'],
                defaults={
                    'name': event['name'],
                    'deadline_time': event['deadline_time'],
                    'is_current': event['is_current'],
                    'is_finished': event['finished'],
                    'average_entry_score': event.get('average_entry_score') or 0,
                    'highest_score': event.get('highest_score') or 0,
                },
            )
        self.stdout.write(f'  Synced {len(events)} gameweeks')

    def _sync_teams(self, teams):
        for team in teams:
            PremTeam.objects.update_or_create(
                id=team['id'],
                defaults={
                    'name': team['name'],
                    'short_name': team['short_name'],
                    'strength_overall_home': team['strength_overall_home'],
                    'strength_overall_away': team['strength_overall_away'],
                    'strength_attack_home': team['strength_attack_home'],
                    'strength_attack_away': team['strength_attack_away'],
                    'strength_defence_home': team['strength_defence_home'],
                    'strength_defence_away': team['strength_defence_away'],
                },
            )
        self.stdout.write(f'  Synced {len(teams)} teams')

    def _sync_players(self, elements):
        for el in elements:
            Player.objects.update_or_create(
                id=el['id'],
                defaults={
                    'first_name': el['first_name'],
                    'second_name': el['second_name'],
                    'web_name': el['web_name'],
                    'team_id': el['team'],
                    'position': el['element_type'],
                    'now_cost': el['now_cost'],
                    'total_points': el['total_points'],
                    'form': float(el['form'] or 0),
                    'selected_by_percent': float(el['selected_by_percent'] or 0),
                    'transfers_in_event': el['transfers_in_event'],
                    'transfers_out_event': el['transfers_out_event'],
                    'ict_index': float(el['ict_index'] or 0),
                    'influence': float(el['influence'] or 0),
                    'creativity': float(el['creativity'] or 0),
                    'threat': float(el['threat'] or 0),
                    'goals_scored': el['goals_scored'],
                    'assists': el['assists'],
                    'clean_sheets': el['clean_sheets'],
                    'bonus': el['bonus'],
                    'minutes': el['minutes'],
                    'goals_conceded': el['goals_conceded'],
                    'saves': el['saves'],
                    'yellow_cards': el['yellow_cards'],
                    'red_cards': el['red_cards'],
                    'own_goals': el['own_goals'],
                    'penalties_saved': el['penalties_saved'],
                    'penalties_missed': el['penalties_missed'],
                },
            )
        self.stdout.write(f'  Synced {len(elements)} players')

    def _sync_fixtures(self):
        from fpl_data.fetcher import get_fixtures
        raw = get_fixtures()
        count = 0
        for f in raw:
            if f['event'] is None:
                continue
            Fixture.objects.update_or_create(
                id=f['id'],
                defaults={
                    'gameweek_id': f['event'],
                    'home_team_id': f['team_h'],
                    'away_team_id': f['team_a'],
                    'team_h_difficulty': f['team_h_difficulty'],
                    'team_a_difficulty': f['team_a_difficulty'],
                    'kickoff_time': f.get('kickoff_time'),
                    'finished': f['finished'],
                    'team_h_score': f.get('team_h_score'),
                    'team_a_score': f.get('team_a_score'),
                },
            )
            count += 1
        self.stdout.write(f'  Synced {count} fixtures')

    def _sync_player_histories(self, elements):
        synced = 0
        gameweek_ids = set(Gameweek.objects.values_list('id', flat=True))
        for el in elements:
            try:
                summary = get_player_summary(el['id'])
            except Exception as e:
                self.stdout.write(f'  Warning: could not fetch history for player {el["id"]}: {e}')
                continue
            for hist in summary.get('history', []):
                gw_id = hist['round']
                if gw_id not in gameweek_ids:
                    continue
                PlayerHistory.objects.update_or_create(
                    player_id=el['id'],
                    gameweek_id=gw_id,
                    defaults={
                        'total_points': hist['total_points'],
                        'minutes': hist['minutes'],
                        'goals_scored': hist['goals_scored'],
                        'assists': hist['assists'],
                        'clean_sheets': hist['clean_sheets'],
                        'bonus': hist['bonus'],
                        'value': hist['value'],
                        'goals_conceded': hist['goals_conceded'],
                        'saves': hist['saves'],
                        'yellow_cards': hist['yellow_cards'],
                        'red_cards': hist['red_cards'],
                        'own_goals': hist['own_goals'],
                        'penalties_saved': hist['penalties_saved'],
                        'penalties_missed': hist['penalties_missed'],
                    },
                )
                synced += 1
        self.stdout.write(f'  Synced {synced} player history records')
