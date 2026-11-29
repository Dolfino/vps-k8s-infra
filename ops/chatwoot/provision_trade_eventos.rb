# Execute via Rails runner. Preview runs against the restored acceptance database.
apply = ENV['TRADE_APPLY'] == 'yes'
if apply
  abort 'Unexpected production database' unless ActiveRecord::Base.connection_db_config.database == 'chatwoot_production'
  expected_team = Integer(ENV.fetch('TRADE_TEAM_ID'))
  expected_inbox = Integer(ENV.fetch('TRADE_INBOX_ID'))
else
  config = ActiveRecord::Base.connection_db_config.configuration_hash
  rehearsal = ENV.fetch('TRADE_REHEARSAL_DB')
  abort 'Expected an isolated rehearsal database' unless rehearsal.match?(/\Atrade_hml_[a-z0-9]+_chatwoot_production\z/)
  ActiveRecord::Base.establish_connection(config.merge(database: rehearsal))
end

account = Account.find(1)
agent = account.users.find_by!(email: 'davidsilva@ideiasmkt.com.br')
team_name = 'trade e eventos'
inbox_name = 'WhatsApp Trade e Eventos'
callback = 'https://evo.ideiasmkt.com.br/chatwoot/webhook/WhatsApp%20Trade%20e%20Eventos'

account.with_lock do
  team = account.teams.find_or_create_by!(name: team_name)
  boxes = account.inboxes.where(name: inbox_name).limit(2).to_a
  raise 'Duplicate inbox name' if boxes.size > 1

  inbox = boxes.first || account.inboxes.create!(name: inbox_name, channel: Channel::Api.create!(account: account, webhook_url: callback))
  raise 'Unexpected inbox channel' unless inbox.channel.is_a?(Channel::Api) && inbox.channel.webhook_url == callback
  if apply && [team.id, inbox.id] != [expected_team, expected_inbox]
    raise 'IDs differ from reviewed Kanban configuration'
  end
  raise 'Review existing team members' if team.team_members.where.not(user_id: agent.id).exists?
  raise 'Review existing inbox agents' if inbox.inbox_members.where.not(user_id: agent.id).exists?
  team.team_members.find_or_create_by!(user_id: agent.id)
  inbox.inbox_members.find_or_create_by!(user_id: agent.id)

  rule = account.automation_rules.find_or_initialize_by(name: 'Trade e Eventos - atribuir time')
  attributes = {
    event_name: 'conversation_created', active: true,
    conditions: [{ 'attribute_key' => 'inbox_id', 'filter_operator' => 'equal_to', 'values' => [inbox.id.to_s], 'query_operator' => nil }],
    actions: [{ 'action_name' => 'assign_team', 'action_params' => [team.id] }]
  }
  raise 'Review existing routing rule' if rule.persisted? && attributes.any? { |key, value| rule.public_send(key) != value }
  rule.update!(attributes)
  puts({ team: team.id, inbox: inbox.id, team_members: team.team_members.pluck(:user_id),
         inbox_members: inbox.inbox_members.pluck(:user_id), rule: rule.id, apply: apply }.to_json)
  raise ActiveRecord::Rollback unless apply
end
