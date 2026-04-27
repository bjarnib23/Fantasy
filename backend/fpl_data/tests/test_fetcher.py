import pytest
from unittest.mock import patch, MagicMock
from fpl_data.fetcher import get_bootstrap, get_fixtures, get_player_summary, get_entry, get_entry_picks


def make_response(data):
    mock = MagicMock()
    mock.json.return_value = data
    return mock


class TestGetBootstrap:
    @patch('fpl_data.fetcher.requests.get')
    def test_returns_json(self, mock_get):
        mock_get.return_value = make_response({'events': [], 'teams': [], 'elements': []})
        result = get_bootstrap()
        assert result == {'events': [], 'teams': [], 'elements': []}
        mock_get.assert_called_once_with(
            'https://fantasy.premierleague.com/api/bootstrap-static/', timeout=10
        )

    @patch('fpl_data.fetcher.requests.get')
    def test_raises_on_http_error(self, mock_get):
        import requests
        mock_get.return_value = MagicMock()
        mock_get.return_value.raise_for_status.side_effect = requests.HTTPError('404')
        with pytest.raises(requests.HTTPError):
            get_bootstrap()


class TestGetFixtures:
    @patch('fpl_data.fetcher.requests.get')
    def test_returns_list(self, mock_get):
        mock_get.return_value = make_response([{'id': 1}])
        result = get_fixtures()
        assert result == [{'id': 1}]


class TestGetPlayerSummary:
    @patch('fpl_data.fetcher.requests.get')
    def test_uses_correct_url(self, mock_get):
        mock_get.return_value = make_response({'history': []})
        get_player_summary(42)
        mock_get.assert_called_once_with(
            'https://fantasy.premierleague.com/api/element-summary/42/', timeout=10
        )


class TestGetEntry:
    @patch('fpl_data.fetcher.requests.get')
    def test_uses_correct_url(self, mock_get):
        mock_get.return_value = make_response({'id': 123})
        get_entry(123)
        mock_get.assert_called_once_with(
            'https://fantasy.premierleague.com/api/entry/123/', timeout=10
        )


class TestGetEntryPicks:
    @patch('fpl_data.fetcher.requests.get')
    def test_uses_correct_url(self, mock_get):
        mock_get.return_value = make_response({'picks': []})
        get_entry_picks(123, 5)
        mock_get.assert_called_once_with(
            'https://fantasy.premierleague.com/api/entry/123/event/5/picks/', timeout=10
        )
